import { useState } from "react";
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { isAxiosError } from "axios";
import {
  createListing,
  deleteListing,
  deleteListingImage,
  getListingById,
  getListings,
  reportListing,
  republishListing,
  respondToListing,
  updateListing,
  uploadListingImages,
} from "@/api/listings";
import { queryKeys } from "@/lib/queryKeys";
import type {
  CreateListingRequest,
  ListingsParams,
  ReportRequest,
  RespondToListingRequest,
  UpdateListingRequest,
} from "@/types/api-aliases";

export function useListingsQuery(params?: ListingsParams) {
  return useQuery({
    queryKey: queryKeys.listings.list(params),
    queryFn: () => getListings(params),
  });
}

export function useListingsPagesQuery(
  params: NonNullable<ListingsParams>,
  pages: number,
) {
  const pageNumbers = Array.from(
    { length: Math.max(1, pages) },
    (_, index) => index + 1,
  );

  return useQueries({
    queries: pageNumbers.map((page) => {
      const pageParams = { ...params, Page: page };

      return {
        queryKey: queryKeys.listings.list(pageParams),
        queryFn: () => getListings(pageParams),
      };
    }),
  });
}

export function useListingQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.listings.detail(id),
    queryFn: () => getListingById(id),
    enabled: Boolean(id),
    retry: (failureCount, error) =>
      !(isAxiosError(error) && error.response?.status === 404) &&
      failureCount < 3,
  });
}

export function useCreateListingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateListingRequest) => createListing(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.listings.all() });
    },
  });
}

export function useUpdateListingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateListingRequest }) =>
      updateListing(id, data),
    onSuccess: (_listing, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.listings.all() });
      queryClient.invalidateQueries({
        queryKey: queryKeys.listings.detail(id),
      });
    },
  });
}

export function useDeleteListingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteListing(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.listings.all() });
    },
  });
}

export function useRespondToListingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RespondToListingRequest }) =>
      respondToListing(id, data),
    onSuccess: (_transfer, { id }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.listings.detail(id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.transfers() });
    },
  });
}

export function useReportListingMutation() {
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ReportRequest }) =>
      reportListing(id, data),
  });
}

export function useRepublishListingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, durationDays }: { id: string; durationDays?: number }) =>
      republishListing(id, durationDays),
    onSuccess: (_result, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.listings.all() });
      queryClient.invalidateQueries({
        queryKey: queryKeys.listings.detail(id),
      });
    },
  });
}

export function useUploadListingImagesMutation() {
  const [progress, setProgress] = useState(0);
  const queryClient = useQueryClient();

  const mutation = useMutation<
    Awaited<ReturnType<typeof uploadListingImages>>,
    Error,
    { listingId: string; files: File[] }
  >({
    mutationFn: ({ listingId, files }) =>
      uploadListingImages(listingId, files, setProgress),
    onMutate: () => setProgress(0),
    onSettled: () => setProgress(0),
    onSuccess: (_images, { listingId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.listings.detail(listingId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.listings.all() });
    },
  });

  return { ...mutation, progress };
}

export function useDeleteListingImageMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      listingId,
      imageId,
    }: {
      listingId: string;
      imageId: string;
    }) => deleteListingImage(listingId, imageId),
    onSuccess: (_result, { listingId }) => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.listings.detail(listingId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.listings.all() });
    },
  });
}
