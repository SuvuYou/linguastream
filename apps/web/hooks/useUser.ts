import {
  getCurrentUserRoute,
  updateUserRoute,
  type CurrentUser,
  type UpdateUser,
} from "@linguastream/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api/client";

export function useUser() {
  return useQuery<CurrentUser>({
    queryKey: ["user"],
    queryFn: () => apiRequest(getCurrentUserRoute),
    staleTime: Infinity,
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (change: UpdateUser) =>
      apiRequest(updateUserRoute, { body: change }),
    onSuccess: (user) => {
      queryClient.setQueryData(["user"], user);
    },
  });
}
