import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from "@nestjs/common";
import {
  parseYoutubeTranscript,
  transcriptToJson3,
  youtubeTrackId,
  type addTranscriptRoute,
  type ApiError,
  type CaptureLookup,
  type RequestBody,
  type RequestQuery,
  type createCaptureRoute,
  type lookupCaptureRoute,
} from "@linguastream/contracts";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { ProcessingService } from "../processing/processing.service";
import { UsageService } from "../usage/usage.service";
import { CapturesRepository, type NewCapture, type StoredTrack } from "./captures.repository";

export const PROCESSING_VERSION = 1;
export const PASTED_TRACK_PREFIX = "paste";

const UNAVAILABLE_FOR_LEGAL_REASONS = 451;

export function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export function transcriptCharacters(raw: string): number {
  const events = (JSON.parse(raw) as { events?: { segs?: { utf8?: unknown }[] }[] }).events ?? [];
  let characters = 0;
  for (const event of events) {
    for (const seg of event.segs ?? []) if (typeof seg.utf8 === "string") characters += seg.utf8.trim().length;
  }
  return characters;
}

export function isJson3(raw: string): boolean {
  try {
    return Array.isArray((JSON.parse(raw) as { events?: unknown })?.events);
  } catch {
    return false;
  }
}

@Injectable()
export class CapturesService {
  constructor(
    @Inject(CapturesRepository) private readonly captures: CapturesRepository,
    @Inject(ProcessingService) private readonly processing: ProcessingService,
    @Inject(UsageService) private readonly usage: UsageService,
  ) {}

  async lookup(userId: string, query: RequestQuery<typeof lookupCaptureRoute>): Promise<CaptureLookup> {
    if (await this.captures.isBlocked(query.youtube_video_id)) return { status: "blocked" };

    const track = await this.captures.findTrack({
      userId,
      youtubeVideoId: query.youtube_video_id,
      youtubeTrackId: query.youtube_track_id,
      contentHash: query.hash,
      processingVersion: PROCESSING_VERSION,
    });
    return track ? { status: "exists", video_id: track.videoId } : { status: "new" };
  }

  async create(
    userId: string,
    { video, track }: RequestBody<typeof createCaptureRoute>,
  ): Promise<{ track: StoredTrack; created: boolean }> {
    if (await this.captures.isBlocked(video.youtube_video_id)) throw this.blocked();
    if (video.playable_in_embed === false) {
      throw new UnprocessableEntityException({ error: "This video doesn't allow embedding" } satisfies ApiError);
    }
    if (!isJson3(track.raw_json3)) {
      throw new BadRequestException({ error: "Invalid request: track.raw_json3 is not a json3 caption file" } satisfies ApiError);
    }

    return this.store(userId, {
      youtubeVideoId: video.youtube_video_id,
      title: video.title,
      channelName: video.channel_name,
      durationMs: video.duration_ms,
      language: track.language,
      youtubeTrackId: youtubeTrackId(track.language, track.kind),
      isAutoCaptions: track.kind === "asr",
      raw: track.raw_json3,
    });
  }

  /** A transcript pasted from YouTube's "Show transcript" panel, stored and processed like a capture (D-154). */
  async createFromTranscript(
    userId: string,
    { video, text }: RequestBody<typeof addTranscriptRoute>,
  ): Promise<{ track: StoredTrack; created: boolean }> {
    if (await this.captures.isBlocked(video.youtube_video_id)) throw this.blocked();
    const parsed = parseYoutubeTranscript(text);
    if (!parsed.ok) {
      throw new BadRequestException({
        error: parsed.error === "no-times" ? "This text has no times" : "This text has no lines",
      } satisfies ApiError);
    }
    const language = (await this.captures.learningLanguage(userId)) ?? "de";
    return this.store(userId, {
      youtubeVideoId: video.youtube_video_id,
      title: video.title,
      channelName: video.channel_name,
      durationMs: video.duration_ms,
      language,
      youtubeTrackId: `${PASTED_TRACK_PREFIX}.${language}`,
      isAutoCaptions: false,
      raw: transcriptToJson3(parsed.lines, video.duration_ms),
    });
  }

  private blocked() {
    return new HttpException({ error: "This video can't be added to LinguaStream" } satisfies ApiError, UNAVAILABLE_FOR_LEGAL_REASONS);
  }

  private async store(
    userId: string,
    capture: Omit<NewCapture, "userId" | "contentHash" | "processingVersion" | "rawJson3"> & { raw: string },
  ): Promise<{ track: StoredTrack; created: boolean }> {
    const { raw, ...fields } = capture;
    const key = {
      userId,
      youtubeVideoId: fields.youtubeVideoId,
      youtubeTrackId: fields.youtubeTrackId,
      contentHash: sha256(raw),
      processingVersion: PROCESSING_VERSION,
    };
    const existing = await this.captures.findTrack(key);
    if (existing) return { track: existing, created: false };

    const refund = await this.usage.reserveTransfer(userId, transcriptCharacters(raw));
    let result: { track: StoredTrack; created: boolean };
    try {
      result = await this.captures.create({ ...fields, ...key, rawJson3: gzipSync(raw) });
    } catch (err) {
      await refund();
      throw err;
    }
    if (!result.created) await refund();
    else {
      await this.processing.enqueue(result.track.trackId);
      await this.usage.count(userId, "videos");
    }
    return result;
  }
}