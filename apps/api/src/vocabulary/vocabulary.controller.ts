import { Controller, Get, Inject, NotFoundException, Patch, Put } from "@nestjs/common";
import {
  getVocabularyWordRoute,
  setWordStatusRoute,
  updateVocabularyWordRoute,
  type ApiError,
  type RequestBody,
  type RequestParams,
  type SetWordStatus,
  type VocabularyWordDetail,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody, ValidParams } from "../http/valid-input.decorators";
import { VocabularyWordService } from "./vocabulary-word.service";
import { VocabularyRepository } from "./vocabulary.repository";

const notFound = () => new NotFoundException({ error: "Word not found" } satisfies ApiError);

@Controller("vocabulary")
export class VocabularyController {
  constructor(
    @Inject(VocabularyRepository) private readonly vocabulary: VocabularyRepository,
    @Inject(VocabularyWordService) private readonly words: VocabularyWordService,
  ) {}

  @Put("status")
  async setStatus(
    @CurrentUser() user: AuthUser,
    @ValidBody(setWordStatusRoute) body: RequestBody<typeof setWordStatusRoute>,
  ): Promise<SetWordStatus> {
    await this.vocabulary.setStatus(user.id, body);
    return body;
  }

  @Get("words/:wordId")
  async word(
    @CurrentUser() user: AuthUser,
    @ValidParams(getVocabularyWordRoute) params: RequestParams<typeof getVocabularyWordRoute>,
  ): Promise<VocabularyWordDetail> {
    return (await this.words.get(user.id, params.wordId)) ?? Promise.reject(notFound());
  }

  @Patch("words/:wordId")
  async update(
    @CurrentUser() user: AuthUser,
    @ValidParams(updateVocabularyWordRoute) params: RequestParams<typeof updateVocabularyWordRoute>,
    @ValidBody(updateVocabularyWordRoute) body: RequestBody<typeof updateVocabularyWordRoute>,
  ): Promise<VocabularyWordDetail> {
    return (await this.words.update(user.id, params.wordId, body)) ?? Promise.reject(notFound());
  }
}
