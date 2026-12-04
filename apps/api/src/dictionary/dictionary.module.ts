import { Module } from "@nestjs/common";
import { GeminiClient } from "../ai/gemini.client";
import { UsageModule } from "../usage/usage.module";
import { UsersModule } from "../users/users.module";
import { VocabularyModule } from "../vocabulary/vocabulary.module";
import { DictionaryController } from "./dictionary.controller";
import { DictionaryRepository } from "./dictionary.repository";
import { PhrasesRepository } from "./phrases.repository";
import { RelatedService } from "./related.service";
import { GeminiWordAi, WORD_AI } from "./word-ai";
import { WordLookupController } from "./word-lookup.controller";
import { WordLookupRepository } from "./word-lookup.repository";
import { WordLookupService } from "./word-lookup.service";
import { SenseRepository } from "./sense.repository";
import { SenseService } from "./sense.service";
import { UsageTipService } from "./usage-tip.service";
import { WordSaveService } from "./word-save.service";
import { WordPackRepository } from "./word-pack.repository";
import { WordPackService } from "./word-pack.service";

@Module({
  imports: [UsageModule, UsersModule, VocabularyModule],
  controllers: [WordLookupController, DictionaryController],
  providers: [
    WordLookupRepository,
    WordLookupService,
    PhrasesRepository,
    WordSaveService,
    SenseRepository,
    SenseService,
    UsageTipService,
    DictionaryRepository,
    RelatedService,
    WordPackRepository,
    WordPackService,
    GeminiClient,
    { provide: WORD_AI, useClass: GeminiWordAi },
  ],
  exports: [WordPackService, DictionaryRepository],
})
export class DictionaryModule {}
