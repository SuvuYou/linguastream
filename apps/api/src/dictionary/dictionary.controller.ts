import { Controller, Get, Inject } from "@nestjs/common";
import {
  getWordEtymologyRoute,
  getWordRelationsRoute,
  type RequestParams,
  type WordEtymology,
  type WordRelations,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidParams } from "../http/valid-input.decorators";
import { UsersRepository } from "../users/users.repository";
import { DictionaryRepository } from "./dictionary.repository";

@Controller("dictionary")
export class DictionaryController {
  constructor(
    @Inject(DictionaryRepository) private readonly dictionary: DictionaryRepository,
    @Inject(UsersRepository) private readonly users: UsersRepository,
  ) {}

  @Get(":language/:lemma/related")
  async related(
    @ValidParams(getWordRelationsRoute) params: RequestParams<typeof getWordRelationsRoute>,
  ): Promise<WordRelations> {
    return { entries: await this.dictionary.relations(params.language, params.lemma) };
  }

  @Get(":language/:lemma/etymology")
  async etymology(
    @CurrentUser() user: AuthUser,
    @ValidParams(getWordEtymologyRoute) params: RequestParams<typeof getWordEtymologyRoute>,
  ): Promise<WordEtymology> {
    const nativeLanguage = (await this.users.findProfile(user.id))?.nativeLanguage ?? "en";
    return { entries: await this.dictionary.etymology(params.language, params.lemma, nativeLanguage) };
  }
}
