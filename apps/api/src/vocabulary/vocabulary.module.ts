import { Module } from "@nestjs/common";
import { VocabularyWordService } from "./vocabulary-word.service";
import { VocabularyController } from "./vocabulary.controller";
import { VocabularyRepository } from "./vocabulary.repository";
import { WordPlacesRepository } from "./word-places.repository";
import { WordPlacesService } from "./word-places.service";

@Module({
  controllers: [VocabularyController],
  providers: [VocabularyRepository, VocabularyWordService, WordPlacesRepository, WordPlacesService],
  exports: [VocabularyRepository],
})
export class VocabularyModule {}
