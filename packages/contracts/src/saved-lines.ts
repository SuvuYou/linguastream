import { z } from "zod";
import { defineRoute } from "./route.js";

export const SavedLine = z.object({
  id: z.uuid(),
  video_id: z.uuid(),
  line_id: z.uuid().nullable(),
  start_ms: z.number().int().nonnegative(),
  end_ms: z.number().int().nonnegative(),
  text: z.string(),
  translation: z.string().nullable(),
  created_at: z.iso.datetime(),
});

export type SavedLine = z.infer<typeof SavedLine>;

export const SavedLines = z.object({ lines: z.array(SavedLine) });

export type SavedLines = z.infer<typeof SavedLines>;

export const listSavedLinesRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/saved-lines",
  params: z.object({ videoId: z.uuid() }),
  response: SavedLines,
});

export const saveLineRoute = defineRoute({
  method: "POST",
  path: "/api/videos/:videoId/lines/:index/save",
  params: z.object({ videoId: z.uuid(), index: z.coerce.number().int().nonnegative() }),
  response: SavedLine,
});

export const SavedLineDeleted = z.object({ saved_line_id: z.uuid() });

export type SavedLineDeleted = z.infer<typeof SavedLineDeleted>;

export const deleteSavedLineRoute = defineRoute({
  method: "DELETE",
  path: "/api/saved-lines/:savedLineId",
  params: z.object({ savedLineId: z.uuid() }),
  response: SavedLineDeleted,
});
