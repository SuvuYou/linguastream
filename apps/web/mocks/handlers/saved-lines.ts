import {
  deleteSavedLineRoute,
  listSavedLinesRoute,
  saveLineRoute,
  type SavedLine,
} from "@linguastream/contracts";
import { mockVideos } from "../fixtures/watch";
import { mockRoute } from "../mockRoute";

const saved = new Map<string, SavedLine>();

export const savedLinesHandlers = [
  mockRoute(listSavedLinesRoute, ({ params }) => ({
    lines: [...saved.values()]
      .filter((line) => line.video_id === params.videoId)
      .sort((a, b) => a.start_ms - b.start_ms),
  })),
  mockRoute(saveLineRoute, ({ params }) => {
    const line = mockVideos[params.videoId!]?.lines.find((l) => l.index === Number(params.index));
    if (!line) return undefined;
    const existing = [...saved.values()].find(
      (entry) => entry.video_id === params.videoId && entry.start_ms === line.start_ms,
    );
    if (existing) return existing;
    const entry: SavedLine = {
      id: crypto.randomUUID(),
      video_id: params.videoId!,
      line_id: crypto.randomUUID(),
      start_ms: line.start_ms,
      end_ms: line.end_ms,
      text: line.text,
      translation: line.translation,
      created_at: new Date().toISOString(),
    };
    saved.set(entry.id, entry);
    return entry;
  }),
  mockRoute(deleteSavedLineRoute, ({ params }) =>
    saved.delete(params.savedLineId!) ? { saved_line_id: params.savedLineId! } : undefined,
  ),
];
