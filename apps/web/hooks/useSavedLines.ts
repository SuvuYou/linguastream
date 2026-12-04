"use client";

import {
  deleteSavedLineRoute,
  listSavedLinesRoute,
  saveLineRoute,
  type Line,
  type SavedLine,
  type SavedLines,
} from "@linguastream/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api/client";

export interface LineActions {
  isSaved(line: Line): boolean;
  onReplay(line: Line): void;
  onCopy(line: Line): void;
  onToggleSave(line: Line): void;
  breakdown?: { index: number | null; onToggle(line: Line): void };
}

const keyOf = (videoId: string) => ["saved-lines", videoId];

export function useSavedLines(videoId: string, enabled: boolean) {
  return useQuery({
    queryKey: keyOf(videoId),
    queryFn: () => apiRequest(listSavedLinesRoute, { params: { videoId } }),
    enabled,
  });
}

function placeholder(videoId: string, line: Line): SavedLine {
  return {
    id: crypto.randomUUID(),
    video_id: videoId,
    line_id: null,
    start_ms: line.start_ms,
    end_ms: line.end_ms,
    text: line.text,
    translation: line.translation,
    created_at: new Date().toISOString(),
  };
}

export function useToggleSavedLine(videoId: string) {
  const queryClient = useQueryClient();
  const key = keyOf(videoId);

  return useMutation({
    mutationFn: async ({ line, saved }: { line: Line; saved: SavedLine | undefined }): Promise<unknown> =>
      saved
        ? apiRequest(deleteSavedLineRoute, { params: { savedLineId: saved.id } })
        : apiRequest(saveLineRoute, { params: { videoId, index: String(line.index) } }),
    onMutate: async ({ line, saved }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<SavedLines>(key);
      const lines = previous?.lines ?? [];
      queryClient.setQueryData<SavedLines>(key, {
        lines: saved
          ? lines.filter((entry) => entry.id !== saved.id)
          : [...lines, placeholder(videoId, line)].sort((a, b) => a.start_ms - b.start_ms),
      });
      return { previous };
    },
    onError: (_error, { saved }, context) => {
      queryClient.setQueryData(key, context?.previous);
      toast.error(saved ? "Couldn't remove the line" : "Couldn't save the line");
    },
    onSuccess: (_result, { saved }) => {
      toast(saved ? "Line removed" : "Line saved", { id: "saved-line" });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useLineActions(videoId: string, enabled: boolean, jump: (ms: number) => void): LineActions {
  const { data } = useSavedLines(videoId, enabled);
  const { mutate: toggle } = useToggleSavedLine(videoId);
  const saved = data?.lines;

  const savedFor = useCallback((line: Line) => saved?.find((entry) => entry.start_ms === line.start_ms), [saved]);

  return useMemo(
    () => ({
      isSaved: (line) => savedFor(line) !== undefined,
      onReplay: (line) => jump(line.start_ms),
      onCopy: (line) => {
        navigator.clipboard.writeText(line.text).then(
          () => toast("Line copied", { id: "line-copied" }),
          () => toast.error("Couldn't copy the line"),
        );
      },
      onToggleSave: (line) => toggle({ line, saved: savedFor(line) }),
    }),
    [jump, savedFor, toggle],
  );
}
