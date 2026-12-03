import type {
  ModerationListingsParams,
  ModerationListingsResponse,
  RejectListingRequest,
} from "@/types/api-aliases";
import { apiClient } from "./client";

const MODERATION_LISTINGS_ENDPOINT = "/api/v1/moderation/listings";

export async function getModerationListings(
  params?: ModerationListingsParams,
): Promise<ModerationListingsResponse> {
  const { data } = await apiClient.get<ModerationListingsResponse>(
    MODERATION_LISTINGS_ENDPOINT,
    { params },
  );

  return data;
}

export async function approveListing(id: string): Promise<void> {
  await apiClient.patch<void>(`${MODERATION_LISTINGS_ENDPOINT}/${id}/approve`);
}

export async function rejectListing(
  id: string,
  data: RejectListingRequest,
): Promise<void> {
  await apiClient.patch<void>(
    `${MODERATION_LISTINGS_ENDPOINT}/${id}/reject`,
    data,
  );
}
