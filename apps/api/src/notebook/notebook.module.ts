import { Module } from "@nestjs/common";
import { DictionaryModule } from "../dictionary/dictionary.module";
import { NotebookController } from "./notebook.controller";
import { NotebookRepository } from "./notebook.repository";
import { NotebookService } from "./notebook.service";

@Module({
  imports: [DictionaryModule],
  controllers: [NotebookController],
  providers: [NotebookRepository, NotebookService],
})
export class NotebookModule {}
