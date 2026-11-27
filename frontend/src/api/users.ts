import type {
  FavoritesResponse,
  TransferDto,
  TransferStatus,
  UpdateProfileRequest,
  UserProfileDto,
} from "@/types/api-aliases";
import { apiClient } from "./client";

const USERS_ENDPOINT = "/api/v1/users";
const CURRENT_USER_ENDPOINT = `${USERS_ENDPOINT}/me`;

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
