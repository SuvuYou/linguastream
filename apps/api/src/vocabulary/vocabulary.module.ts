import { Module } from "@nestjs/common";
import { VocabularyWordService } from "./vocabulary-word.service";
import { VocabularyController } from "./vocabulary.controller";
import { VocabularyRepository } from "./vocabulary.repository";
import { WordConnectionsRepository } from "./word-connections.repository";
import { WordConnectionsService } from "./word-connections.service";

@Module({
  controllers: [VocabularyController],
  providers: [VocabularyRepository, VocabularyWordService, WordConnectionsRepository, WordConnectionsService],
  exports: [VocabularyRepository],
})
export class VocabularyModule {}
