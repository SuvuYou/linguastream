import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  Inject,
  Logger,
  NotFoundException,
  Post,
  Put,
  Res,
} from "@nestjs/common";
import {
  getWordUsesRoute,
  lookupWordRoute,
  saveWordRoute,
  getWordSenseRoute,
  setWordSenseRoute,
  type RequestBody,
  type WordSense,
  type ApiError,
  type RequestParams,
  type SavedWord,
  type WordLookup,
  type WordUses,
} from "@linguastream/contracts";
import type { Response } from "express";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody, ValidParams } from "../http/valid-input.decorators";
import { UsageService } from "../usage/usage.service";
import { SenseService } from "./sense.service";
import { WordLookupService } from "./word-lookup.service";
import { WordSaveService } from "./word-save.service";

export const LOOKUP_BUDGET_MS = 200;

@Controller("videos")
export class WordLookupController {
  private readonly logger = new Logger("WordLookup");

  constructor(
    @Inject(WordLookupService) private readonly lookups: WordLookupService,
    @Inject(WordSaveService) private readonly saves: WordSaveService,
    @Inject(SenseService) private readonly senses: SenseService,
    @Inject(UsageService) private readonly usage: Pick<UsageService, "count">,
  ) {}

  @Get(":videoId/words/:lemma/uses")
  async uses(
    @CurrentUser() user: AuthUser,
    @ValidParams(getWordUsesRoute) params: RequestParams<typeof getWordUsesRoute>,
  ): Promise<WordUses> {
    const uses = await this.lookups.uses(user.id, params.videoId, params.lemma);
    if (!uses) throw new NotFoundException({ error: "Video not found" } satisfies ApiError);
    return uses;
  }

  @Get(":videoId/lines/:index/words/:i")
  async lookup(
    @CurrentUser() user: AuthUser,
    @ValidParams(lookupWordRoute) params: RequestParams<typeof lookupWordRoute>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<WordLookup> {
    const started = performance.now();
    const result = await this.lookups.lookup({ userId: user.id, ...params });
    const ms = Math.round(performance.now() - started);
    res.setHeader("Server-Timing", `lookup;dur=${ms}`);
    if (ms > LOOKUP_BUDGET_MS) this.logger.warn(`Word lookup took ${ms} ms (budget ${LOOKUP_BUDGET_MS} ms)`);
    else this.logger.debug(`Word lookup ${ms} ms`);
    if (!result) throw new NotFoundException({ error: "Word not found" } satisfies ApiError);
    void this.usage.count(user.id, "lookups");
    return result;
  }

  @Post(":videoId/lines/:index/words/:i/save")
  @HttpCode(200)
  async save(
    @CurrentUser() user: AuthUser,
    @ValidParams(saveWordRoute) params: RequestParams<typeof saveWordRoute>,
  ): Promise<SavedWord> {
    const saved = await this.saves.save({ userId: user.id, ...params });
    if (!saved) throw new NotFoundException({ error: "Word not found" } satisfies ApiError);
    return saved;
  }

  @Get(":videoId/lines/:index/words/:i/sense")
  async sense(
    @CurrentUser() user: AuthUser,
    @ValidParams(getWordSenseRoute) params: RequestParams<typeof getWordSenseRoute>,
  ): Promise<WordSense> {
    const sense = await this.senses.get({ userId: user.id, ...params });
    if (!sense) throw new NotFoundException({ error: "Word not found" } satisfies ApiError);
    return sense;
  }

  @Put(":videoId/lines/:index/words/:i/sense")
  async setSense(
    @CurrentUser() user: AuthUser,
    @ValidParams(setWordSenseRoute) params: RequestParams<typeof setWordSenseRoute>,
    @ValidBody(setWordSenseRoute) body: RequestBody<typeof setWordSenseRoute>,
  ): Promise<WordSense> {
    const sense = await this.senses.set({ userId: user.id, ...params }, body);
    if (sense === "invalid") throw new BadRequestException({ error: "That meaning isn't in the dictionary" } satisfies ApiError);
    if (!sense) throw new NotFoundException({ error: "Word not found" } satisfies ApiError);
    return sense;
  }
}
