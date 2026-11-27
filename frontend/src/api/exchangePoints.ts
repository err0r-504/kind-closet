import type {
  ExchangePointDetailsDto,
  ExchangePointMarkerDto,
  ExchangePointsParams,
} from "@/types/api-aliases";
import { apiClient } from "./client";

const EXCHANGE_POINTS_ENDPOINT = "/api/v1/exchange-points";

export async function getExchangePoints(
  params?: ExchangePointsParams,
): Promise<ExchangePointMarkerDto[]> {
  const { data } = await apiClient.get<ExchangePointMarkerDto[]>(
    EXCHANGE_POINTS_ENDPOINT,
    { params },
  );

  return data;
}

export async function getExchangePointById(
  id: string,
): Promise<ExchangePointDetailsDto> {
  const { data } = await apiClient.get<ExchangePointDetailsDto>(
    `${EXCHANGE_POINTS_ENDPOINT}/${id}`,
  );

  return data;
}
