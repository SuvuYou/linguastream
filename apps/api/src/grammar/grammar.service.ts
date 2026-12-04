import { Inject, Injectable } from "@nestjs/common";
import type { LineGrammar } from "@linguastream/contracts";
import { lineGrammar } from "./grammar";
import { GrammarRepository } from "./grammar.repository";

const NOMINAL = new Set(["NOUN", "PROPN"]);

@Injectable()
export class GrammarService {
  constructor(@Inject(GrammarRepository) private readonly grammar: GrammarRepository) {}

  async line(userId: string, videoId: string, index: number): Promise<LineGrammar | null> {
    const line = await this.grammar.line(userId, videoId, index);
    if (!line) return null;
    const lemmas = line.words.filter((w) => NOMINAL.has(w.pos ?? "")).map((w) => w.lemma ?? w.text);
    const nouns = await this.grammar.nouns(line.language, lemmas);
    return lineGrammar(index, line.words, nouns);
  }
}
