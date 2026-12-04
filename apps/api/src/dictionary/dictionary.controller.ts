import { Controller, Get, Inject } from "@nestjs/common";
import {
  getWordEtymologyRoute,
  getWordRelationsRoute,
  getWordUsageRoute,
  type RequestParams,
  type RequestQuery,
  type WordEtymology,
  type WordRelations,
  type WordUsage,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidParams, ValidQuery } from "../http/valid-input.decorators";
import { UsersRepository } from "../users/users.repository";
import { DictionaryRepository } from "./dictionary.repository";
import { RelatedService } from "./related.service";
import { UsageTipService } from "./usage-tip.service";

@Controller("dictionary")
export class DictionaryController {
  constructor(
    @Inject(DictionaryRepository) private readonly dictionary: DictionaryRepository,
    @Inject(UsersRepository) private readonly users: UsersRepository,
    @Inject(RelatedService) private readonly relatedWords: RelatedService,
    @Inject(UsageTipService) private readonly usageTips: UsageTipService,
  ) {}

  @Get(":language/:lemma/related")
  async related(
    @CurrentUser() user: AuthUser,
    @ValidParams(getWordRelationsRoute) params: RequestParams<typeof getWordRelationsRoute>,
  ): Promise<WordRelations> {
    return { entries: await this.relatedWords.related(user.id, params.language, params.lemma) };
  }

  @Get(":language/:lemma/etymology")
  async etymology(
    @CurrentUser() user: AuthUser,
    @ValidParams(getWordEtymologyRoute) params: RequestParams<typeof getWordEtymologyRoute>,
  ): Promise<WordEtymology> {
    const nativeLanguage = (await this.users.findProfile(user.id))?.nativeLanguage ?? "en";
    return { entries: await this.dictionary.etymology(params.language, params.lemma, nativeLanguage) };
  }

  @Get(":language/:lemma/usage")
  async usage(
    @CurrentUser() user: AuthUser,
    @ValidParams(getWordUsageRoute) params: RequestParams<typeof getWordUsageRoute>,
    @ValidQuery(getWordUsageRoute) query: RequestQuery<typeof getWordUsageRoute>,
  ): Promise<WordUsage> {
    const nativeLanguage = (await this.users.findProfile(user.id))?.nativeLanguage ?? "en";
    return this.usageTips.tip({ userId: user.id, ...params, ...query, nativeLanguage });
  }
}
