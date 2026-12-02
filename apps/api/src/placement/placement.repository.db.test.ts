import { db } from "@linguastream/db";
import { PlacementRepository } from "./placement.repository";

const repo = new PlacementRepository();

/** 10 000 ranked lemmas `w1` … `w10000`, count falling with rank; every one has a dictionary entry. */
async function seedFrequencies(names: number[] = []) {
  const ranks = Array.from({ length: 10_000 }, (_, i) => i + 1);
  await db.lemmaFrequency.createMany({
    data: ranks.map((rank) => ({ language: "de", word: `w${rank}`, count: BigInt(20_000 - rank), rank })),
  });
  await db.dictionaryEntry.createMany({
    data: ranks.map((rank) => ({
      language: "de",
      word: `w${rank}`,
      wordLower: `w${rank}`,
      pos: names.includes(rank) ? "name" : "noun",
      senses: [],
      senseCount: 0,
    })),
  });
}

let n = 0;
async function user() {
  n++;
  return db.user.create({
    data: { firebaseUid: `place-${n}`, email: `place-${n}@example.com`, nativeLanguage: "uk", learningLanguage: "de" },
  });
}

const statuses = async (userId: string, lemmas: string[]) =>
  Object.fromEntries(
    (
      await db.vocabularyWord.findMany({
        where: { userId, lemma: { in: lemmas } },
        select: { lemma: true, status: true, statusSource: true },
      })
    ).map((row) => [row.lemma, `${row.status}/${row.statusSource}`]),
  );

describe("PlacementRepository (Postgres)", () => {
  it("returns the seven bands with spread-out samples, no names, and rising coverage", async () => {
    await seedFrequencies([1]);
    const bands = await repo.bands("de");

    expect(bands.map((b) => [b.from_rank, b.to_rank])).toEqual([
      [1, 100], [101, 300], [301, 600], [601, 1000], [1001, 2000], [2001, 4000], [4001, 8000],
    ]);
    expect(bands.every((b) => b.sample.length === 6)).toBe(true);
    expect(bands[0]!.sample).not.toContain("w1");
    expect(bands[1]!.sample[0]).toBe("w101");
    expect(bands[1]!.sample.at(-1)).not.toBe("w106");
    const coverage = bands.map((b) => b.coverage);
    expect(coverage).toEqual([...coverage].sort((a, b) => a - b));
    expect(coverage.at(-1)).toBeLessThan(1);
    expect(await repo.bands("de")).toEqual(bands);
  });

  it("returns empty bands for a language without a frequency list", async () => {
    const bands = await repo.bands("pt");
    expect(bands.every((b) => b.sample.length === 0 && b.coverage === 0)).toBe(true);
  });

  it("ranks the preview line's words, leaving names and words off the list unranked", async () => {
    await db.lemmaFrequency.createMany({
      data: [
        { language: "de", word: "heute", count: 900n, rank: 120 },
        { language: "de", word: "ich", count: 5000n, rank: 3 },
        { language: "de", word: "frühstücken", count: 10n, rank: 9000 },
      ],
    });
    const preview = await repo.preview("de");
    expect(preview.slice(0, 3)).toEqual([
      { text: "Heute", rank: 120 },
      { text: "zeige", rank: null },
      { text: "ich", rank: 3 },
    ]);
    expect(preview.find((w) => w.text === "Hamburg")).toEqual({ text: "Hamburg", rank: null });
    expect(preview.find((w) => w.text === "frühstückt.")).toEqual({ text: "frühstückt.", rank: 9000 });
    expect(preview.find((w) => w.text === "mich")).toEqual({ text: "mich", rank: 3 });
    expect(await repo.preview("pt")).toEqual([]);
  });

  it("marks words up to the rank known, and lowering removes only placement words that aren't saved", async () => {
    await seedFrequencies();
    const learner = await user();
    const other = await user();

    expect(await repo.save(learner.id, "de", 1000)).toBe(1000);
    expect(await statuses(learner.id, ["w1", "w1000", "w1001"])).toEqual({
      w1: "known/placement",
      w1000: "known/placement",
    });
    expect(await db.vocabularyWord.count({ where: { userId: other.id } })).toBe(0);

    await db.vocabularyWord.update({
      where: { userId_language_lemma: { userId: learner.id, language: "de", lemma: "w900" } },
      data: { savedAt: new Date() },
    });
    expect(await repo.save(learner.id, "de", 300)).toBe(301);
    expect(await statuses(learner.id, ["w300", "w301", "w900"])).toEqual({
      w300: "known/placement",
      w900: "known/placement",
    });

    expect(await repo.save(learner.id, "de", 0)).toBe(1);
    expect(await db.card.count()).toBe(0);
  });

  it("leaves words that already have a status of their own", async () => {
    await seedFrequencies();
    const learner = await user();
    const own = [
      { lemma: "w1", status: "unknown", statusSource: "manual" },
      { lemma: "w2", status: "ignored", statusSource: "manual" },
      { lemma: "w3", status: "learning", statusSource: "save" },
      { lemma: "w4", status: "known", statusSource: "manual" },
    ] as const;
    await db.vocabularyWord.createMany({ data: own.map((w) => ({ ...w, userId: learner.id, language: "de" })) });

    expect(await repo.save(learner.id, "de", 100)).toBe(96);
    expect(await statuses(learner.id, ["w1", "w2", "w3", "w4", "w5"])).toEqual({
      w1: "unknown/manual",
      w2: "ignored/manual",
      w3: "learning/save",
      w4: "known/manual",
      w5: "known/placement",
    });
    await repo.save(learner.id, "de", 0);
    expect(await db.vocabularyWord.count({ where: { userId: learner.id } })).toBe(4);
  });

  it("stores the rank every time and the onboarding time once", async () => {
    await seedFrequencies();
    const learner = await user();
    await repo.save(learner.id, "de", 600);
    const first = await db.user.findUniqueOrThrow({ where: { id: learner.id } });
    expect(first.placementRank).toBe(600);
    expect(first.onboardedAt).not.toBeNull();

    await repo.save(learner.id, "de", 2000);
    const second = await db.user.findUniqueOrThrow({ where: { id: learner.id } });
    expect(second.placementRank).toBe(2000);
    expect(second.onboardedAt).toEqual(first.onboardedAt);
  });

  it("places at 8 000 within 3 s and logs the time (target under 1 s, measured on the real dictionary)", async () => {
    await seedFrequencies();
    const learner = await user();
    const started = performance.now();
    expect(await repo.save(learner.id, "de", 8000)).toBe(8000);
    const ms = performance.now() - started;
    console.info(`placement at 8 000: ${Math.round(ms)} ms`);
    expect(ms).toBeLessThan(3000);
  });
});
