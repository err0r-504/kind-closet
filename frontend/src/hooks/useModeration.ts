import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  approveListing,
  getModerationListings,
  rejectListing,
} from "@/api/moderation";
import { queryKeys } from "@/lib/queryKeys";
import type {
  ModerationListingsParams,
  RejectListingRequest,
} from "@/types/api-aliases";

export function useModerationListingsQuery(params?: ModerationListingsParams) {
  return useQuery({
    queryKey: queryKeys.moderation.listings(params),
    queryFn: () => getModerationListings(params),
  });
}

function useInvalidateModeration() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.moderation.all() });
    queryClient.invalidateQueries({ queryKey: queryKeys.listings.all() });
  };
}

export function useApproveListingMutation() {
  const invalidateModeration = useInvalidateModeration();

  return useMutation({
    mutationFn: (id: string) => approveListing(id),
    onSuccess: invalidateModeration,
  });
}

export function useRejectListingMutation() {
  const invalidateModeration = useInvalidateModeration();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RejectListingRequest }) =>
      rejectListing(id, data),
    onSuccess: invalidateModeration,
  });
}
