import { Module } from "@nestjs/common";
import { GeminiClient } from "../ai/gemini.client";
import { DictionaryRepository } from "../dictionary/dictionary.repository";
import { GeminiWordAi, WORD_AI } from "../dictionary/word-ai";
import { WordPackRepository } from "../dictionary/word-pack.repository";
import { WordPackService } from "../dictionary/word-pack.service";
import { VocabularyRepository } from "../vocabulary/vocabulary.repository";
import { SpendLimiter, clockProvider } from "../usage/spend-limiter";
import { UsageCounter } from "../usage/usage-counter";
import { UsageStore, redisClientProvider } from "../usage/usage-store";
import { ProcessingRepository } from "./processing.repository";
import { ProcessingWorker } from "./processing-worker";
import { ReanalyseService, lineAnalyserProvider } from "./reanalyse/reanalyse.service";
import { TrackProcessor, stepHandlersProvider } from "./track-processor";

@Module({
  providers: [
    ProcessingRepository,
    TrackProcessor,
    stepHandlersProvider,
    ProcessingWorker,
    ReanalyseService,
    lineAnalyserProvider,
    redisClientProvider,
    UsageStore,
    clockProvider,
    SpendLimiter,
    UsageCounter,
    GeminiClient,
    DictionaryRepository,
    WordPackRepository,
    WordPackService,
    VocabularyRepository,
    { provide: WORD_AI, useClass: GeminiWordAi },
  ],
})
export class WorkerModule {}
