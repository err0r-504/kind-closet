import type {
  FavoritesResponse,
  PublicUserDto,
  ReviewRequest,
  TransferDto,
  TransferStatus,
  UpdateProfileRequest,
  UserProfileDto,
} from "@/types/api-aliases";
import { apiClient } from "./client";

const USERS_ENDPOINT = "/api/v1/users";
const CURRENT_USER_ENDPOINT = `${USERS_ENDPOINT}/me`;
const TRANSFERS_ENDPOINT = "/api/v1/transfers";

export async function getPublicUser(id: string): Promise<PublicUserDto> {
  const { data } = await apiClient.get<PublicUserDto>(`${USERS_ENDPOINT}/${id}`);

  return data;
}

export async function updateProfile(
  data: UpdateProfileRequest,
): Promise<UserProfileDto> {
  const { data: user } = await apiClient.patch<UserProfileDto>(
    CURRENT_USER_ENDPOINT,
    data,
  );

  return user;
}

export async function getUserTransfers(
  status?: TransferStatus,
): Promise<TransferDto[]> {
  const { data } = await apiClient.get<TransferDto[]>(
    `${CURRENT_USER_ENDPOINT}/transfers`,
    { params: { status } },
  );

  return data;
}

export async function getUserFavorites(): Promise<FavoritesResponse> {
  const { data } = await apiClient.get<FavoritesResponse>(
    `${CURRENT_USER_ENDPOINT}/favorites`,
  );

  return data;
}

export async function getTransferById(id: string): Promise<TransferDto> {
  const { data } = await apiClient.get<TransferDto>(
    `${TRANSFERS_ENDPOINT}/${id}`,
  );

  return data;
}

export async function confirmTransfer(id: string): Promise<TransferDto> {
  const { data } = await apiClient.post<TransferDto>(
    `${TRANSFERS_ENDPOINT}/${id}/confirm`,
  );

  return data;
}

export async function cancelTransfer(id: string): Promise<TransferDto> {
  const { data } = await apiClient.post<TransferDto>(
    `${TRANSFERS_ENDPOINT}/${id}/cancel`,
  );

  return data;
}

export async function createReview(
  transferId: string,
  data: ReviewRequest,
): Promise<void> {
  await apiClient.post<void>(`${TRANSFERS_ENDPOINT}/${transferId}/reviews`, data);
}
