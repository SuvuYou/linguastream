import { createHash } from "node:crypto";
import { HttpException, Inject, Injectable, Logger } from "@nestjs/common";
import type { DictionaryEntry, SensePick, SetWordSense, WordSense } from "@linguastream/contracts";
import { vocabularyLemma } from "../processing/index/lemma-counts";
import { isRelationGloss } from "../ai/prompts/sense";
import { errorReason } from "../processing/processing-error";
import { UsageService } from "../usage/usage.service";
import { DictionaryRepository } from "./dictionary.repository";
import { SenseRepository, type SenseKey } from "./sense.repository";
import { WORD_AI, type WordAi } from "./word-ai";
import type { LookupRequest } from "./word-lookup.service";
import { WordLookupRepository, type LookupLine } from "./word-lookup.repository";

export const sentenceHash = (sentence: string) => createHash("sha256").update(sentence).digest("hex");

interface Context {
  line: LookupLine;
  lemma: string;
  word: string;
  entries: DictionaryEntry[];
  key: SenseKey;
}

@Injectable()
export class SenseService {
  private readonly logger = new Logger("Sense");

  constructor(
    @Inject(WordLookupRepository) private readonly lookups: WordLookupRepository,
    @Inject(DictionaryRepository) private readonly dictionary: DictionaryRepository,
    @Inject(SenseRepository) private readonly senses: SenseRepository,
    @Inject(UsageService) private readonly usage: Pick<UsageService, "startAiCall">,
    @Inject(WORD_AI) private readonly ai: Pick<WordAi, "pickSense">,
  ) {}

  async get(request: LookupRequest): Promise<WordSense | null> {
    const context = await this.context(request);
    if (!context) return null;
    const { line, lemma, word, entries, key } = context;
    const options = entries.flatMap((entry) =>
      entry.senses.map((sense, index) => ({ entry, index, gloss: sense.gloss })),
    );
    if (options.length === 0) return { pick: null, reason: "no_entry" };
    if (options.length === 1 && !isRelationGloss(options[0]!.gloss)) {
      const only = options[0]!;
      return { pick: { entry_word: only.entry.word, entry_pos: only.entry.pos, sense_index: 0, gloss: null, source: "single" }, reason: null };
    }
    const stored = await this.senses.find(key);
    if (stored) return { pick: stored, reason: null };

    try {
      await this.usage.startAiCall(request.userId, "ai_meaning");
    } catch (err) {
      if (err instanceof HttpException) return { pick: null, reason: "limit" };
      throw err;
    }
    let answer;
    try {
      answer = await this.ai.pickSense(
        {
          sentence: line.text,
          word,
          lemma,
          senses: options.map((option, n) => ({ n: n + 1, pos: option.entry.pos, gloss: option.gloss })),
        },
        line.language,
        line.nativeLanguage,
      );
    } catch (err) {
      this.logger.warn(`Sense pick failed: ${errorReason(err)}`);
      return { pick: null, reason: "unavailable" };
    }
    if (!answer) return { pick: null, reason: "unavailable" };
    const chosen = options[answer.n - 1]!;
    const pick = {
      entry_word: chosen.entry.word,
      entry_pos: chosen.entry.pos,
      sense_index: chosen.index,
      gloss: answer.gloss,
      source: "ai" as const,
    };
    await this.senses.save(key, pick);
    await this.senses.markConnections(key, line.lineId, pick, false);
    return { pick, reason: null };
  }

  async set(request: LookupRequest, choice: SetWordSense): Promise<WordSense | "invalid" | null> {
    const context = await this.context(request);
    if (!context) return null;
    const entry = context.entries.find((e) => e.word === choice.entry_word && e.pos === choice.entry_pos);
    if (!entry || !entry.senses[choice.sense_index]) return "invalid";
    const pick: SensePick = { ...choice, gloss: null, source: "user" };
    await this.senses.save(context.key, { ...pick, source: "user" });
    await this.senses.markConnections(context.key, context.line.lineId, pick, true);
    return { pick, reason: null };
  }

  async pickFor(userId: string, language: string, lemma: string, sentence: string): Promise<SensePick | null> {
    return this.senses.find({ userId, language, lemma, sentenceHash: sentenceHash(sentence) });
  }

  private async context({ userId, videoId, index, i }: LookupRequest): Promise<Context | null> {
    const line = await this.lookups.line(userId, videoId, index);
    const token = line?.words.find((w) => w.i === i);
    const lemma = token ? vocabularyLemma(token) : null;
    if (!line || !token || !lemma) return null;
    const found = await this.dictionary.fullEntries(line.language, lemma);
    const entries = [...found.filter((e) => e.word === lemma), ...found.filter((e) => e.word !== lemma)];
    return {
      line,
      lemma,
      word: token.text,
      entries,
      key: { userId, language: line.language, lemma, sentenceHash: sentenceHash(line.text) },
    };
  }
}
