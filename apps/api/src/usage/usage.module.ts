import { Module } from "@nestjs/common";
import { UsersModule } from "../users/users.module";
import { SpendLimiter, clockProvider } from "./spend-limiter";
import { UsageController } from "./usage.controller";
import { UsageCounter } from "./usage-counter";
import { UsageService } from "./usage.service";
import { UsageStore, redisClientProvider } from "./usage-store";

@Module({
  imports: [UsersModule],
  controllers: [UsageController],
  providers: [redisClientProvider, UsageStore, clockProvider, SpendLimiter, UsageCounter, UsageService],
  exports: [UsageService, SpendLimiter, UsageCounter],
})
export class UsageModule {}
