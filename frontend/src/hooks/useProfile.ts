import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getUserFavorites, getUserTransfers, updateProfile } from "@/api/users";
import { queryKeys } from "@/lib/queryKeys";
import { useAuthStore } from "@/store/authStore";
import type {
  TransferStatus,
  UpdateProfileRequest,
} from "@/types/api-aliases";

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateProfileRequest) => updateProfile(data),
    onSuccess: (user) => {
      useAuthStore.getState().setUser(user);
      queryClient.setQueryData(queryKeys.users.me(), user);
    },
  });
}

export function useUserTransfersQuery(status?: TransferStatus) {
  return useQuery({
    queryKey: queryKeys.users.transfers(status),
    queryFn: () => getUserTransfers(status),
  });
}

export function useUserFavoritesQuery() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return useQuery({
    queryKey: queryKeys.users.favorites(),
    queryFn: getUserFavorites,
    enabled: isAuthenticated,
  });
}
