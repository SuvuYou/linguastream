import { Controller, Post, Res } from "@nestjs/common";
import { addTranscriptRoute, type CaptureCreated, type RequestBody } from "@linguastream/contracts";
import type { Response } from "express";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { RateLimit } from "../http/rate-limit";
import { ValidBody } from "../http/valid-input.decorators";
import { CapturesService } from "./captures.service";

@Controller("videos")
export class TranscriptsController {
  constructor(private readonly captures: CapturesService) {}

  @Post("transcript")
  @RateLimit(10)
  async create(
    @CurrentUser() user: AuthUser,
    @ValidBody(addTranscriptRoute) body: RequestBody<typeof addTranscriptRoute>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CaptureCreated> {
    const { track, created } = await this.captures.createFromTranscript(user.id, body);
    if (!created) res.status(200);
    return { video_id: track.videoId, track_id: track.trackId, status: track.status };
  }
}
