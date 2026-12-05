"use client";

import {
  DEFAULT_PREFERENCES,
  mergePreferences,
  getPreferencesRoute,
  updatePreferencesRoute,
  type RequestBody,
  type UserPreferences,
} from "@linguastream/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api/client";

const KEY = ["preferences"];

export function usePreferences() {
  const query = useQuery({
    queryKey: KEY,
    queryFn: () => apiRequest(getPreferencesRoute),
    staleTime: Infinity,
  });
  return query.data ?? DEFAULT_PREFERENCES;
}

type PreferencesChange = RequestBody<typeof updatePreferencesRoute>;

export function useUpdatePreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (change: PreferencesChange) =>
      apiRequest(updatePreferencesRoute, { body: change }),
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: KEY });
      const previous = queryClient.getQueryData<UserPreferences>(KEY);
      queryClient.setQueryData<UserPreferences>(
        KEY,
        mergePreferences(previous ?? DEFAULT_PREFERENCES, change),
      );
      return { previous };
    },
    onError: (_error, change, context) => {
      queryClient.setQueryData(KEY, context?.previous);
      toast.error(
        change.card_layout
          ? "Couldn't save the card layout"
          : change.word_colours
            ? "Couldn't save the word colours"
            : change.line_end
              ? "Couldn't save the player setting"
              : "Couldn't save the subtitle setting",
      );
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(KEY, saved);
    },
  });
}
