"use client";

import { parseYoutubeTranscript, type addTranscriptRoute, type RequestBody } from "@linguastream/contracts";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAddTranscript } from "@/hooks/useAddVideo";
import { ApiRequestError } from "@/lib/api/client";
import { formatTime } from "@/lib/watch/lines";
import type { PreviewInfo } from "./VideoPreview";

function failure(error: unknown): string {
  if (error instanceof ApiRequestError && error.status === 451) return "This video can't be added.";
  if (error instanceof ApiRequestError && error.status === 429) return "Too many videos at once. Try again in a minute.";
  return "Couldn't add it. Try again.";
}

export default function PasteTab({
  youtubeVideoId,
  info,
  onDone,
}: {
  youtubeVideoId: string | null;
  info: PreviewInfo | null;
  onDone(): void;
}) {
  const [text, setText] = useState("");
  const add = useAddTranscript();
  const parsed = text.trim() ? parseYoutubeTranscript(text) : null;
  const lines = parsed?.ok ? parsed.lines : null;
  const ready = youtubeVideoId !== null && info?.status === "ready" && lines !== null;

  const submit = () => {
    if (!ready || !info) return;
    const body: RequestBody<typeof addTranscriptRoute> = {
      video: {
        youtube_video_id: youtubeVideoId,
        title: info.title.trim() || youtubeVideoId,
        channel_name: info.author || undefined,
        duration_ms: info.durationMs ?? undefined,
      },
      text,
    };
    add.mutate(body, { onSuccess: onDone });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="add-video-transcript">Transcript from YouTube</Label>
        <p id="add-video-transcript-help" className="text-[13px] text-text-3">
          On YouTube, open the description and press <b>Show transcript</b>. Select the transcript with the mouse, from the
          first line to the last, copy it and paste it here. Times are needed.
        </p>
        <Textarea
          id="add-video-transcript"
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-describedby="add-video-transcript-help"
          placeholder={"0:00 Hallo zusammen!\n0:04 Heute sind wir in Hamburg."}
          className="h-36 font-mono text-[13px]"
        />
        {parsed && !parsed.ok && (
          <p role="alert" className="text-sm text-text-2">
            {parsed.error === "no-times"
              ? "This text has no times. Copy it from YouTube's transcript panel, which shows a time before each line."
              : "No lines found in this text."}
          </p>
        )}
        {lines && (
          <p role="status" className="text-[13px] text-text-3">
            {lines.length} {lines.length === 1 ? "line" : "lines"}, {formatTime(lines[0]!.start_ms)}–{formatTime(lines.at(-1)!.start_ms)}
          </p>
        )}
      </div>
      {add.isError && (
        <p role="alert" className="text-sm text-text-2">
          {failure(add.error)}
        </p>
      )}
      <Button className="self-end" disabled={!ready || add.isPending} onClick={submit}>
        {add.isPending ? "Adding…" : "Add and prepare"}
      </Button>
    </div>
  );
}
