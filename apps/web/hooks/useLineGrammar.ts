"use client";

import { getLineGrammarRoute } from "@linguastream/contracts";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";

export function useLineGrammar(videoId: string, index: number | null) {
  return useQuery({
    queryKey: ["line-grammar", videoId, index],
    queryFn: () => apiRequest(getLineGrammarRoute, { params: { videoId, index: String(index) } }),
    enabled: index !== null,
    staleTime: Infinity,
  });
}
