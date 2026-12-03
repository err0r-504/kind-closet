import type {
  ExchangePointDetailsDto,
  ExchangePointMarkerDto,
  ExchangePointsParams,
  InventoryOperationRequest,
  UpdatePointRequest,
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

export async function updateExchangePoint(
  id: string,
  data: UpdatePointRequest,
): Promise<void> {
  await apiClient.patch<void>(`${EXCHANGE_POINTS_ENDPOINT}/${id}`, data);
}

export async function acceptInventory(
  id: string,
  data: InventoryOperationRequest,
): Promise<void> {
  await apiClient.post<void>(
    `${EXCHANGE_POINTS_ENDPOINT}/${id}/inventory/accept`,
    data,
  );
}

export async function issueInventory(
  id: string,
  data: InventoryOperationRequest,
): Promise<void> {
  await apiClient.post<void>(
    `${EXCHANGE_POINTS_ENDPOINT}/${id}/inventory/issue`,
    data,
  );
}
