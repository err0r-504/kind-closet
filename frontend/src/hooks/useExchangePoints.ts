import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getExchangePointById,
  getExchangePoints,
  updateExchangePoint,
} from "@/api/exchangePoints";
import { queryKeys } from "@/lib/queryKeys";
import type {
  ExchangePointsParams,
  UpdatePointRequest,
} from "@/types/api-aliases";

export function useExchangePointsQuery(params?: ExchangePointsParams) {
  return useQuery({
    queryKey: queryKeys.exchangePoints.list(params),
    queryFn: () => getExchangePoints(params),
  });
}

export function useExchangePointQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.exchangePoints.detail(id),
    queryFn: () => getExchangePointById(id),
    enabled: Boolean(id),
  });
}

export type UpdateExchangePointVariables = {
  id: string;
  data: UpdatePointRequest;
};

export function useUpdateExchangePointMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: UpdateExchangePointVariables) =>
      updateExchangePoint(id, data),
    onSuccess: (_result, { id }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.exchangePoints.detail(id),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.exchangePoints.all(),
      });
    },
  });
}
