import "./load-env";
import { db } from "@linguastream/db";
import type { NearbyLine } from "./dictionary/word-lookup.repository";
import type { StoredWord } from "./processing/analyse/analyse";
import { planSplitRepair } from "./vocabulary/split-repair";

const apply = process.argv.includes("--apply");

const LINE_SELECT = {
  id: true,
  index: true,
  trackId: true,
  startMs: true,
  endMs: true,
  text: true,
  words: true,
  translations: {
    where: { translation: { status: "ready" as const } },
    select: { text: true, translation: { select: { language: true } } },
  },
};

type LineRow = {
  id: string;
  index: number;
  startMs: number;
  endMs: number;
  text: string;
  words: unknown;
  translations: { text: string; translation: { language: string } }[];
};

const toNearby = (row: LineRow, native: string): NearbyLine => ({
  index: row.index,
  lineId: row.id,
  startMs: row.startMs,
  endMs: row.endMs,
  text: row.text,
  translation: row.translations.find((t) => t.translation.language === native)?.text ?? null,
  words: (row.words as StoredWord[] | null) ?? [],
});

async function main() {
  const connections = await db.connection.findMany({
    where: { lineId: { not: null }, nextLineId: null },
    select: {
      id: true,
      line: { select: LINE_SELECT },
      word: { select: { lemma: true, user: { select: { nativeLanguage: true } } } },
    },
  });
  let found = 0;
  for (const connection of connections) {
    const line = connection.line;
    if (!line) continue;
    const native = connection.word.user.nativeLanguage;
    const neighbours = await db.line.findMany({
      where: { trackId: line.trackId, index: { in: [line.index - 1, line.index + 1] } },
      select: LINE_SELECT,
    });
    const plan = planSplitRepair(
      connection.word.lemma,
      toNearby(line, native),
      neighbours.map((n) => toNearby(n, native)),
    );
    if (!plan) continue;
    found++;
    const lines = [line, ...neighbours].filter((l) => l.id === plan.lineId || l.id === plan.nextLineId).map((l) => l.index);
    console.log(`${connection.id}  ${connection.word.lemma}: line ${line.index} → lines ${lines.sort((a, b) => a - b).join("–")}`);
    if (apply) await db.connection.update({ where: { id: connection.id }, data: plan });
  }
  console.log(
    found === 0
      ? `Checked ${connections.length} connection(s): nothing to repair.`
      : apply
        ? `Repaired ${found} of ${connections.length} connection(s).`
        : `${found} of ${connections.length} connection(s) would be repaired. Run again with --apply to write.`,
  );
  await db.$disconnect();
}

void main();
