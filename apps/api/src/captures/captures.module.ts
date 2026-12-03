import { Module } from "@nestjs/common";
import { ProcessingModule } from "../processing/processing.module";
import { UsageModule } from "../usage/usage.module";
import { CapturesController } from "./captures.controller";
import { CapturesRepository } from "./captures.repository";
import { CapturesService } from "./captures.service";
import { minExtensionVersionProvider } from "./extension-version";
import { TranscriptsController } from "./transcripts.controller";

@Module({
  imports: [ProcessingModule, UsageModule],
  controllers: [CapturesController, TranscriptsController],
  providers: [CapturesService, CapturesRepository, minExtensionVersionProvider],
})
export class CapturesModule {}
