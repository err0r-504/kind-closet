import type {
  CreateListingRequest,
  ListingDetailsDto,
  ListingImageDto,
  ListingsParams,
  ListingsResponse,
  PaginatedListingsResponse,
  ReportRequest,
  RespondToListingRequest,
  TransferDto,
  UpdateListingRequest,
} from "@/types/api-aliases";
import { createUploadProgressHandler } from "@/lib/uploadProgress";
import { apiClient } from "./client";

const LISTINGS_ENDPOINT = "/api/v1/listings";

export async function getListings(
  params?: ListingsParams,
): Promise<ListingsResponse> {
  const { data } = await apiClient.get<PaginatedListingsResponse>(
    LISTINGS_ENDPOINT,
    { params, paramsSerializer: { indexes: null } },
  );

  return data?.items ?? [];
}

export async function getListingById(id: string): Promise<ListingDetailsDto> {
  const { data } = await apiClient.get<ListingDetailsDto>(
    `${LISTINGS_ENDPOINT}/${id}`,
  );

  return data;
}

export async function createListing(
  data: CreateListingRequest,
): Promise<ListingDetailsDto> {
  const { data: listing } = await apiClient.post<ListingDetailsDto>(
    LISTINGS_ENDPOINT,
    data,
  );

  return listing;
}

export async function updateListing(
  id: string,
  data: UpdateListingRequest,
): Promise<ListingDetailsDto> {
  const { data: listing } = await apiClient.patch<ListingDetailsDto>(
    `${LISTINGS_ENDPOINT}/${id}`,
    data,
  );

  return listing;
}

export async function deleteListing(id: string): Promise<void> {
  await apiClient.delete<void>(`${LISTINGS_ENDPOINT}/${id}`);
}

export async function republishListing(
  id: string,
  durationDays?: number,
): Promise<void> {
  await apiClient.post<void>(
    `${LISTINGS_ENDPOINT}/${id}/republish`,
    undefined,
    {
      params: { durationDays },
    },
  );
}

export async function reportListing(
  id: string,
  data: ReportRequest,
): Promise<void> {
  await apiClient.post<void>(`${LISTINGS_ENDPOINT}/${id}/report`, data);
}

export async function respondToListing(
  id: string,
  data: RespondToListingRequest,
): Promise<TransferDto> {
  const { data: transfer } = await apiClient.post<TransferDto>(
    `${LISTINGS_ENDPOINT}/${id}/respond`,
    data,
  );

  return transfer;
}

export async function uploadListingImages(
  listingId: string,
  files: File[],
  onProgress?: (progress: number) => void,
): Promise<ListingImageDto[]> {
  const formData = new FormData();

  files.forEach((file) => formData.append("files", file));

  const { data } = await apiClient.post<ListingImageDto[]>(
    `${LISTINGS_ENDPOINT}/${listingId}/images`,
    formData,
    { onUploadProgress: createUploadProgressHandler(onProgress) },
  );

  return data;
}

export async function deleteListingImage(
  listingId: string,
  imageId: string,
): Promise<void> {
  await apiClient.delete<void>(
    `${LISTINGS_ENDPOINT}/${listingId}/images/${imageId}`,
  );
}
