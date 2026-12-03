import { Controller, Get, Inject } from "@nestjs/common";
import {
  getWordEtymologyRoute,
  getWordRelationsRoute,
  type RequestParams,
  type WordEtymology,
  type WordRelations,
} from "@linguastream/contracts";
import { ValidParams } from "../http/valid-input.decorators";
import { DictionaryRepository } from "./dictionary.repository";

@Controller("dictionary")
export class DictionaryController {
  constructor(@Inject(DictionaryRepository) private readonly dictionary: DictionaryRepository) {}

  @Get(":language/:lemma/related")
  async related(
    @ValidParams(getWordRelationsRoute) params: RequestParams<typeof getWordRelationsRoute>,
  ): Promise<WordRelations> {
    return { entries: await this.dictionary.relations(params.language, params.lemma) };
  }

  @Get(":language/:lemma/etymology")
  async etymology(
    @ValidParams(getWordEtymologyRoute) params: RequestParams<typeof getWordEtymologyRoute>,
  ): Promise<WordEtymology> {
    return { entries: await this.dictionary.etymology(params.language, params.lemma) };
  }
}
