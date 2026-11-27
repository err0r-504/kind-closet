import { useQuery } from "@tanstack/react-query";
import {
  getExchangePointById,
  getExchangePoints,
} from "@/api/exchangePoints";
import { queryKeys } from "@/lib/queryKeys";
import type { ExchangePointsParams } from "@/types/api-aliases";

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
