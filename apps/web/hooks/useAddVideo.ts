"use client";

import { addTranscriptRoute, type RequestBody } from "@linguastream/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";
import { pingExtension, sendEmbedToExtension } from "@/lib/extension/send-to-extension";
import { LIBRARY_QUERY_KEY } from "./useLibrary";

export function useExtensionStatus(enabled: boolean) {
  return useQuery({
    queryKey: ["extension-status"],
    queryFn: pingExtension,
    enabled,
    staleTime: 0,
    retry: false,
  });
}

function useRefreshLibrary() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: [LIBRARY_QUERY_KEY] });
}

export function useSendFromEmbed() {
  const refresh = useRefreshLibrary();
  return useMutation({
    mutationFn: sendEmbedToExtension,
    onSuccess: ({ state }) => {
      if (state === "sent" || state === "in-library") refresh();
    },
  });
}

export function useAddTranscript() {
  const refresh = useRefreshLibrary();
  return useMutation({
    mutationFn: (body: RequestBody<typeof addTranscriptRoute>) => apiRequest(addTranscriptRoute, { body }),
    onSuccess: refresh,
  });
}
