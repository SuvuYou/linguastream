import { Module } from "@nestjs/common";
import { DictionaryModule } from "../dictionary/dictionary.module";
import { BulkController } from "./bulk.controller";
import { BulkRepository } from "./bulk.repository";
import { BulkService } from "./bulk.service";
import { NotebookController } from "./notebook.controller";
import { NotebookRepository } from "./notebook.repository";
import { NotebookService } from "./notebook.service";

@Module({
  imports: [DictionaryModule],
  controllers: [NotebookController, BulkController],
  providers: [NotebookRepository, NotebookService, BulkRepository, BulkService],
})
export class NotebookModule {}
