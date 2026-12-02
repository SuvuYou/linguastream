import { z } from "zod";
import { defineRoute } from "./route.js";

export const PLACEMENT_BANDS = [100, 300, 600, 1000, 2000, 4000, 8000] as const;

export const PLACEMENT_SAMPLE_SIZE = 6;

export const PlacementRank = z.literal([0, ...PLACEMENT_BANDS]);

export type PlacementRank = z.infer<typeof PlacementRank>;

export const PlacementBand = z.object({
  from_rank: z.number().int().positive(),
  to_rank: z.number().int().positive(),
  coverage: z.number().min(0).max(1),
  sample: z.array(z.string()),
});

export type PlacementBand = z.infer<typeof PlacementBand>;

export const PreviewWord = z.object({
  text: z.string(),
  rank: z.number().int().positive().nullable(),
});

export type PreviewWord = z.infer<typeof PreviewWord>;

export const PlacementBands = z.object({
  language: z.string(),
  current_rank: z.number().int().nonnegative().nullable(),
  bands: z.array(PlacementBand),
  preview: z.array(PreviewWord),
});

export type PlacementBands = z.infer<typeof PlacementBands>;

export const getPlacementRoute = defineRoute({
  method: "GET",
  path: "/api/placement",
  response: PlacementBands,
});

export const SetPlacement = z.strictObject({ rank: PlacementRank });

export type SetPlacement = z.infer<typeof SetPlacement>;

export const PlacementSaved = z.object({
  rank: PlacementRank,
  known_from_placement: z.number().int().nonnegative(),
});

export type PlacementSaved = z.infer<typeof PlacementSaved>;

export const setPlacementRoute = defineRoute({
  method: "PUT",
  path: "/api/placement",
  body: SetPlacement,
  response: PlacementSaved,
});
