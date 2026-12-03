import { Module } from "@nestjs/common";
import { SavedLinesController } from "./saved-lines.controller";
import { SavedLinesRepository } from "./saved-lines.repository";

@Module({
  controllers: [SavedLinesController],
  providers: [SavedLinesRepository],
})
export class SavedLinesModule {}
