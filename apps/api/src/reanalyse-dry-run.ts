import "./load-env";
import "reflect-metadata";
import { Logger, Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DictionaryRepository } from "./dictionary/dictionary.repository";
import { ProcessingRepository } from "./processing/processing.repository";
import { ReanalyseService, lineAnalyserProvider } from "./processing/reanalyse/reanalyse.service";

@Module({ providers: [ProcessingRepository, DictionaryRepository, ReanalyseService, lineAnalyserProvider] })
class DryRunModule {}

async function main() {
  const app = await NestFactory.createApplicationContext(DryRunModule, { logger: new Logger() });
  const reports = await app.get(ReanalyseService).run(undefined, { dryRun: true });
  if (reports.length === 0) console.log("Every ready track is on the current analysis version.");
  for (const report of reports) {
    const moved = new Map(report.moves.map((m) => [m.from, m.to]));
    console.log(`\nUser ${report.userId} (${report.language}): ${report.tracks} track(s), ${report.changes.size} lemma(s) change`);
    for (const [from, to] of [...report.changes].sort(([a], [b]) => a.localeCompare(b))) {
      const note = moved.has(from) ? "  [status moves]" : to.size > 1 ? "  [ambiguous, stays]" : "";
      console.log(`  ${from} → ${[...to].join(" | ")}${note}`);
    }
    console.log(`  ${report.moves.length} word status(es) would move`);
  }
  await app.close();
}
void main();
