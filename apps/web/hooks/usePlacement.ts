"use client";

import {
  getPlacementRoute,
  setPlacementRoute,
  type PlacementRank,
} from "@linguastream/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";

export function usePlacement() {
  return useQuery({
    queryKey: ["placement"],
    queryFn: () => apiRequest(getPlacementRoute),
  });
}

export function useSetPlacement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (rank: PlacementRank) =>
      apiRequest(setPlacementRoute, { body: { rank } }),
    onSuccess: () => {
      for (const key of ["user", "placement", "word-pack", "word-lookup"]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}
