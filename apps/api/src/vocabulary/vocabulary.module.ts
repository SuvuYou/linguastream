import { Module } from "@nestjs/common";
import { VocabularyWordService } from "./vocabulary-word.service";
import { VocabularyController } from "./vocabulary.controller";
import { VocabularyRepository } from "./vocabulary.repository";

@Module({
  controllers: [VocabularyController],
  providers: [VocabularyRepository, VocabularyWordService],
  exports: [VocabularyRepository],
})
export class VocabularyModule {}
