import { HttpException, Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { usageLabels, type SenseRef, type WordUsage } from "@linguastream/contracts";
import { errorReason } from "../processing/processing-error";
import { UsageService } from "../usage/usage.service";
import { DictionaryRepository } from "./dictionary.repository";
import { WORD_AI, type WordAi } from "./word-ai";

export interface UsageTipRequest extends SenseRef {
  userId: string;
  language: string;
  lemma: string;
  nativeLanguage: string;
}

@Injectable()
export class UsageTipService {
  private readonly logger = new Logger("UsageTip");

  constructor(
    @Inject(DictionaryRepository)
    private readonly dictionary: Pick<DictionaryRepository, "fullEntries" | "usageNote" | "saveUsageNote">,
    @Inject(UsageService) private readonly usage: Pick<UsageService, "startAiCall">,
    @Inject(WORD_AI) private readonly ai: Pick<WordAi, "usageNote">,
  ) {}

  async tip(request: UsageTipRequest): Promise<WordUsage> {
    const entries = await this.dictionary.fullEntries(request.language, request.lemma);
    const entry = entries.find((e) => e.word === request.entry_word && e.pos === request.entry_pos);
    const sense = entry?.senses[request.sense_index];
    if (!entry || !sense) throw new NotFoundException("No such sense");

    const labels = usageLabels(sense.tags);
    if (labels.length > 0) return { tip: { labels, note: null, source: "dictionary" }, reason: null };

    const key = { word: entry.word, pos: entry.pos, gloss: sense.gloss };
    const cached = await this.dictionary.usageNote(request.language, request.nativeLanguage, key);
    if (cached) return { tip: this.aiTip(cached.note), reason: null };

    try {
      await this.usage.startAiCall(request.userId, "ai_usage_tip");
    } catch (err) {
      if (err instanceof HttpException) return { tip: null, reason: "limit" };
      throw err;
    }
    let answer;
    try {
      answer = await this.ai.usageNote(
        { word: entry.word, pos: entry.pos, gloss: sense.gloss, example: sense.example },
        request.language,
        request.nativeLanguage,
      );
    } catch (err) {
      this.logger.warn(`Usage note failed: ${errorReason(err)}`);
      return { tip: null, reason: "unavailable" };
    }
    if (!answer) return { tip: null, reason: "unavailable" };
    await this.dictionary.saveUsageNote(request.language, request.nativeLanguage, key, answer.note);
    return { tip: this.aiTip(answer.note), reason: null };
  }

  private aiTip(note: string | null): WordUsage["tip"] {
    return note ? { labels: [], note, source: "ai" } : null;
  }
}
