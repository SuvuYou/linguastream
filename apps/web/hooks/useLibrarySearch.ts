"use client";

import { searchLibraryRoute } from "@linguastream/contracts";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";

export function useLibrarySearch(query: string, page: number, exact = false) {
  return useQuery({
    queryKey: ["library-search", query, page, exact],
    queryFn: () => apiRequest(searchLibraryRoute, { query: { q: query, page, exact: exact ? "1" : undefined } }),
    placeholderData: keepPreviousData,
    enabled: query.length > 0,
    staleTime: 60_000,
  });
}
