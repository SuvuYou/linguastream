import { Module } from "@nestjs/common";
import { GrammarController } from "./grammar.controller";
import { GrammarRepository } from "./grammar.repository";
import { GrammarService } from "./grammar.service";

@Module({
  controllers: [GrammarController],
  providers: [GrammarRepository, GrammarService],
})
export class GrammarModule {}
