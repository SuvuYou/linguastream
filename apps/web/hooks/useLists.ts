"use client";

import {
  createListRoute,
  deleteListRoute,
  listListsRoute,
  updateListRoute,
  type CardLayout,
  type CreateList,
  type UpdateList,
  type WordList,
  type WordLists,
} from "@linguastream/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api/client";
import { NOTEBOOK_KEY } from "./useNotebook";
import { useUpdatePreferences } from "./usePreferences";
import { reviewQueueKey } from "./useReview";

export const listsKey = ["lists"];

export function useLists(enabled = true) {
  return useQuery({
    queryKey: listsKey,
    queryFn: () => apiRequest(listListsRoute),
    enabled,
  });
}

function useRefreshLists() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of [listsKey, [NOTEBOOK_KEY], reviewQueueKey]) void queryClient.invalidateQueries({ queryKey: key });
  };
}

export function useCreateList() {
  const refresh = useRefreshLists();
  return useMutation({
    mutationFn: (list: CreateList) => apiRequest(createListRoute, { body: list }),
    onSuccess: (list) => {
      refresh();
      toast.success(`Created the list "${list.name}"`);
    },
  });
}

export function useUpdateList() {
  const refresh = useRefreshLists();
  return useMutation({
    mutationFn: ({ listId, change }: { listId: string; change: UpdateList }) =>
      apiRequest(updateListRoute, { params: { listId }, body: change }),
    onSuccess: refresh,
  });
}

export function useDeleteList() {
  const refresh = useRefreshLists();
  return useMutation({
    mutationFn: (list: WordList) => apiRequest(deleteListRoute, { params: { listId: list.id } }),
    onSuccess: (_result, list) => {
      refresh();
      toast.success(`Deleted the list "${list.name}"`);
    },
    onError: () => toast.error("Couldn't delete the list"),
  });
}

export function useSaveCardLayout(listId: string | undefined) {
  const queryClient = useQueryClient();
  const preferences = useUpdatePreferences();
  const list = useMutation({
    mutationFn: (card_layout: CardLayout | null) =>
      apiRequest(updateListRoute, { params: { listId: listId! }, body: { card_layout } }),
    onMutate: async (card_layout) => {
      await queryClient.cancelQueries({ queryKey: listsKey });
      const previous = queryClient.getQueryData<WordLists>(listsKey);
      if (previous)
        queryClient.setQueryData<WordLists>(listsKey, {
          lists: previous.lists.map((l) => (l.id === listId ? { ...l, card_layout } : l)),
        });
      return { previous };
    },
    onError: (_error, _layout, context) => {
      queryClient.setQueryData(listsKey, context?.previous);
      toast.error("Couldn't save the card layout");
    },
  });
  return (layout: CardLayout | null) =>
    listId ? list.mutate(layout) : layout && preferences.mutate({ card_layout: layout });
}
