"use client";

import { searchLibraryRoute } from "@linguastream/contracts";
import { useInfiniteQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";

export function useLibrarySearch(query: string) {
  return useInfiniteQuery({
    queryKey: ["library-search", query],
    queryFn: ({ pageParam }) => apiRequest(searchLibraryRoute, { query: { q: query, page: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.page_size < last.total ? last.page + 1 : undefined),
    enabled: query.length > 0,
    staleTime: 60_000,
  });
}
