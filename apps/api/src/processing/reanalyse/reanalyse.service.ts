import { Inject, Injectable, Logger } from "@nestjs/common";
import { DictionaryRepository } from "../../dictionary/dictionary.repository";
import { dictionaryLemmaLexicon } from "../../dictionary/verb-lexicon";
import {
  analyseLines,
  type AnalysedLine,
  type StoredLine,
} from "../analyse/analyse";
import { ANALYSIS_VERSION } from "../analyse/analysis-version";
import { nlpAnalyser } from "../analyse/nlp-client";
import { describeError } from "../processing-error";
import { ProcessingRepository } from "../processing.repository";
import {
  collectChanges,
  type LemmaChanges,
  type LemmaMove,
} from "./lemma-moves";

export interface ReanalysisReport {
  userId: string;
  language: string;
  tracks: number;
  changes: LemmaChanges;
  moves: LemmaMove[];
}

export const LINE_ANALYSER = Symbol("LINE_ANALYSER");

export type LineAnalyser = (lines: StoredLine[]) => Promise<AnalysedLine[]>;

export const lineAnalyserProvider = {
  provide: LINE_ANALYSER,
  inject: [DictionaryRepository],
  useFactory: (dictionary: DictionaryRepository): LineAnalyser => {
    const analyse = nlpAnalyser();
    const lexicon = dictionaryLemmaLexicon(dictionary);
    return (lines) => analyseLines(lines, analyse, lexicon);
  },
};

@Injectable()
export class ReanalyseService {
  private readonly logger = new Logger("Reanalysis");

  constructor(
    @Inject(ProcessingRepository)
    private readonly repository: ProcessingRepository,
    @Inject(LINE_ANALYSER) private readonly analyse: LineAnalyser,
  ) {}

  async run(
    version = ANALYSIS_VERSION,
    { dryRun = false } = {},
  ): Promise<ReanalysisReport[]> {
    let libraries;
    try {
      libraries = await this.repository.outdatedLibraries(version);
    } catch (err) {
      this.logger.warn(`Re-analysis skipped: ${describeError(err)}`);
      return [];
    }
    const reports: ReanalysisReport[] = [];
    for (const library of libraries) {
      try {
        const changes: LemmaChanges = new Map();
        const tracks = [];
        for (const trackId of library.trackIds) {
          const lines = await this.repository.lineWords(trackId);
          const before = structuredClone(lines);
          const analysed = await this.analyse(lines);
          collectChanges(before, analysed, changes);
          tracks.push({ trackId, lines: analysed });
        }
        const moves = await this.repository.saveReanalysis(
          library,
          tracks,
          changes,
          version,
          { dryRun },
        );
        reports.push({
          userId: library.userId,
          language: library.language,
          tracks: tracks.length,
          changes,
          moves,
        });
        if (!dryRun)
          this.logger.log(
            `Re-analysed ${tracks.length} track(s) to version ${version}: ${changes.size} lemma(s) changed, ${moves.length} word status(es) moved`,
          );
      } catch (err) {
        this.logger.warn(
          `Re-analysis of ${library.trackIds.length} track(s) failed: ${describeError(err)}`,
        );
      }
    }
    return reports;
  }
}
