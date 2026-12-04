"use client";

import { deleteConnectionRoute, getWordConnectionsRoute, type WordConnection, type WordConnections } from "@linguastream/contracts";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api/client";

const connectionsKey = (wordId: string) => ["word-connections", wordId];

export function useWordConnections(wordId: string, page: number) {
  return useQuery({
    queryKey: [...connectionsKey(wordId), page],
    queryFn: () => apiRequest(getWordConnectionsRoute, { params: { wordId }, query: { page } }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export interface ConnectionRef {
  videoId: string | null;
  connection: WordConnection;
}

function withoutConnection(pages: WordConnections | undefined, connectionId: string): WordConnections | undefined {
  if (!pages) return pages;
  let removed = 0;
  const videos = pages.videos.flatMap((video) => {
    const connections = video.connections.filter((c) => c.id !== connectionId);
    removed += video.connections.length - connections.length;
    return connections.length > 0 ? [{ ...video, connections }] : [];
  });
  return { ...pages, videos, total: Math.max(0, pages.total - removed) };
}

export function useDeleteConnection(wordId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ connection }: ConnectionRef): Promise<void> => {
      await apiRequest(deleteConnectionRoute, { params: { wordId, connectionId: connection.id } });
    },
    onMutate: async ({ connection }) => {
      await queryClient.cancelQueries({ queryKey: connectionsKey(wordId) });
      const before = queryClient.getQueriesData<WordConnections>({ queryKey: connectionsKey(wordId) });
      queryClient.setQueriesData<WordConnections>({ queryKey: connectionsKey(wordId) }, (pages) =>
        withoutConnection(pages, connection.id),
      );
      return { before };
    },
    onSuccess: () => toast.success("Connection deleted"),
    onError: (_error, _ref, context) => {
      for (const [key, data] of context?.before ?? []) queryClient.setQueryData(key, data);
      toast.error("Couldn't delete the connection");
    },
    onSettled: (_data, _error, { videoId }) => {
      void queryClient.invalidateQueries({ queryKey: connectionsKey(wordId) });
      void queryClient.invalidateQueries({ queryKey: ["vocabulary-word"] });
      if (videoId) {
        void queryClient.invalidateQueries({ queryKey: ["saved-words", videoId] });
        void queryClient.invalidateQueries({ queryKey: ["word-pack", videoId] });
        void queryClient.invalidateQueries({ queryKey: ["word-lookup", videoId] });
      }
      void queryClient.invalidateQueries({ queryKey: ["library-search"] });
    },
  });
}
