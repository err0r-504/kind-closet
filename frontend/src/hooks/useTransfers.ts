import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelTransfer,
  confirmTransfer,
  createReview,
  getTransferById,
} from "@/api/users";
import { queryKeys } from "@/lib/queryKeys";
import type { ReviewRequest } from "@/types/api-aliases";

export function useTransferQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.transfers.detail(id),
    queryFn: () => getTransferById(id),
    enabled: Boolean(id),
  });
}

export function useConfirmTransferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => confirmTransfer(id),
    onSuccess: (_transfer, id) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.transfers.detail(id),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.transfersAll(),
      });
    },
  });
}

export function useCancelTransferMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => cancelTransfer(id),
    onSuccess: (_transfer, id) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.transfers.detail(id),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.transfersAll(),
      });
    },
  });
}

type CreateReviewVariables = {
  transferId: string;
  data: ReviewRequest;
  partnerId?: string;
};

export function useCreateReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ transferId, data }: CreateReviewVariables) =>
      createReview(transferId, data),
    onSuccess: (_result, { transferId, partnerId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.transfers.detail(transferId),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.transfersAll(),
      });

      if (partnerId) {
        queryClient.invalidateQueries({
          queryKey: queryKeys.users.publicProfile(partnerId),
        });
      }
    },
  });
}
