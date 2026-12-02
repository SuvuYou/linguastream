import {
  getPlacementRoute,
  setPlacementRoute,
  type RequestBody,
} from "@linguastream/contracts";
import { mockPlacementBands } from "../fixtures/placement";
import { mockRoute } from "../mockRoute";

let currentRank: number | null = null;

export function resetMockPlacement() {
  currentRank = null;
}

export const placementHandlers = [
  mockRoute(getPlacementRoute, () => ({
    ...mockPlacementBands,
    current_rank: currentRank,
  })),
  mockRoute(setPlacementRoute, ({ body }) => {
    const { rank } = body as RequestBody<typeof setPlacementRoute>;
    currentRank = rank;
    return { rank, known_from_placement: rank };
  }),
];
