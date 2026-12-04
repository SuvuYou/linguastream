import { Module } from "@nestjs/common";
import { clockProvider } from "../usage/spend-limiter";
import { ListsController } from "./lists.controller";
import { ListsRepository } from "./lists.repository";
import { ListsService } from "./lists.service";

@Module({
  controllers: [ListsController],
  providers: [ListsRepository, ListsService, clockProvider],
})
export class ListsModule {}
