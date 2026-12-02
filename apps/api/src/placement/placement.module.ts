import { Module } from "@nestjs/common";
import { UsersModule } from "../users/users.module";
import { PlacementController } from "./placement.controller";
import { PlacementRepository } from "./placement.repository";
import { PlacementService } from "./placement.service";

@Module({
  imports: [UsersModule],
  controllers: [PlacementController],
  providers: [PlacementRepository, PlacementService],
})
export class PlacementModule {}
