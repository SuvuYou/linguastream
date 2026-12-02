import { Controller, Delete, Get, Inject, NotFoundException, Patch, Put } from "@nestjs/common";
import {
  deleteConnectionRoute,
  getVocabularyWordRoute,
  getWordPlacesRoute,
  setWordStatusRoute,
  updateVocabularyWordRoute,
  type ApiError,
  type RequestBody,
  type ConnectionDeleted,
  type RequestParams,
  type RequestQuery,
  type SetWordStatus,
  type VocabularyWordDetail,
  type WordPlaces,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody, ValidParams, ValidQuery } from "../http/valid-input.decorators";
import { VocabularyWordService } from "./vocabulary-word.service";
import { VocabularyRepository } from "./vocabulary.repository";
import { WordPlacesService } from "./word-places.service";

const notFound = () => new NotFoundException({ error: "Word not found" } satisfies ApiError);

@Controller("vocabulary")
export class VocabularyController {
  constructor(
    @Inject(VocabularyRepository) private readonly vocabulary: VocabularyRepository,
    @Inject(VocabularyWordService) private readonly words: VocabularyWordService,
    @Inject(WordPlacesService) private readonly places: WordPlacesService,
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

  @Get("words/:wordId/places")
  async wordPlaces(
    @CurrentUser() user: AuthUser,
    @ValidParams(getWordPlacesRoute) params: RequestParams<typeof getWordPlacesRoute>,
    @ValidQuery(getWordPlacesRoute) query: RequestQuery<typeof getWordPlacesRoute>,
  ): Promise<WordPlaces> {
    return (await this.places.places(user.id, params.wordId, query.page)) ?? Promise.reject(notFound());
  }

  @Delete("words/:wordId/connections/:connectionId")
  async deleteConnection(
    @CurrentUser() user: AuthUser,
    @ValidParams(deleteConnectionRoute) params: RequestParams<typeof deleteConnectionRoute>,
  ): Promise<ConnectionDeleted> {
    const deleted = await this.places.deleteConnection(user.id, params.wordId, params.connectionId);
    return deleted ?? Promise.reject(new NotFoundException({ error: "Place not found" } satisfies ApiError));
  }
}
