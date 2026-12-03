import { Controller, Delete, Get, Inject, NotFoundException, Patch, Put } from "@nestjs/common";
import {
  deleteConnectionRoute,
  deleteVocabularyWordRoute,
  getVocabularyWordRoute,
  getWordConnectionsRoute,
  setWordStatusRoute,
  updateVocabularyWordRoute,
  type ApiError,
  type RequestBody,
  type ConnectionDeleted,
  type RequestParams,
  type RequestQuery,
  type SetWordStatus,
  type VocabularyWordDetail,
  type WordDeleted,
  type WordConnections,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody, ValidParams, ValidQuery } from "../http/valid-input.decorators";
import { VocabularyWordService } from "./vocabulary-word.service";
import { VocabularyRepository } from "./vocabulary.repository";
import { WordConnectionsService } from "./word-connections.service";

const notFound = () => new NotFoundException({ error: "Word not found" } satisfies ApiError);

@Controller("vocabulary")
export class VocabularyController {
  constructor(
    @Inject(VocabularyRepository) private readonly vocabulary: VocabularyRepository,
    @Inject(VocabularyWordService) private readonly words: VocabularyWordService,
    @Inject(WordConnectionsService) private readonly connections: WordConnectionsService,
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

  @Delete("words/:wordId")
  async deleteWord(
    @CurrentUser() user: AuthUser,
    @ValidParams(deleteVocabularyWordRoute) params: RequestParams<typeof deleteVocabularyWordRoute>,
  ): Promise<WordDeleted> {
    const word = await this.vocabulary.deleteWord(user.id, params.wordId);
    if (!word) throw notFound();
    return { word_id: params.wordId, ...word };
  }

  @Patch("words/:wordId")
  async update(
    @CurrentUser() user: AuthUser,
    @ValidParams(updateVocabularyWordRoute) params: RequestParams<typeof updateVocabularyWordRoute>,
    @ValidBody(updateVocabularyWordRoute) body: RequestBody<typeof updateVocabularyWordRoute>,
  ): Promise<VocabularyWordDetail> {
    return (await this.words.update(user.id, params.wordId, body)) ?? Promise.reject(notFound());
  }

  @Get("words/:wordId/connections")
  async wordConnections(
    @CurrentUser() user: AuthUser,
    @ValidParams(getWordConnectionsRoute) params: RequestParams<typeof getWordConnectionsRoute>,
    @ValidQuery(getWordConnectionsRoute) query: RequestQuery<typeof getWordConnectionsRoute>,
  ): Promise<WordConnections> {
    return (await this.connections.connections(user.id, params.wordId, query.page)) ?? Promise.reject(notFound());
  }

  @Delete("words/:wordId/connections/:connectionId")
  async deleteConnection(
    @CurrentUser() user: AuthUser,
    @ValidParams(deleteConnectionRoute) params: RequestParams<typeof deleteConnectionRoute>,
  ): Promise<ConnectionDeleted> {
    const deleted = await this.connections.deleteConnection(user.id, params.wordId, params.connectionId);
    return deleted ?? Promise.reject(new NotFoundException({ error: "Place not found" } satisfies ApiError));
  }
}
