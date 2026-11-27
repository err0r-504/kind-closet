import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { createListing, uploadListingImages } from "@/api/listings";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { queryKeys } from "@/lib/queryKeys";
import type {
  CreateListingRequest,
  ListingDetailsDto,
} from "@/types/api-aliases";

export type CreateListingSubmitResult = {
  listing: ListingDetailsDto;
  imagesUploaded: boolean;
};

export type CreateListingFlow = {
  submit: (
    data: CreateListingRequest,
    images: File[],
  ) => Promise<CreateListingSubmitResult | null>;
  retryImagesUpload: (images: File[]) => Promise<boolean>;
  listing: ListingDetailsDto | null;
  listingId: string | null;
  isCreating: boolean;
  isUploadingImages: boolean;
  progress: number;
  createError: string | null;
  imagesError: string | null;
  reset: () => void;
};

export function useCreateListingFlow(): CreateListingFlow {
  const queryClient = useQueryClient();

  const [listing, setListing] = useState<ListingDetailsDto | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [progress, setProgress] = useState(0);
  const [createError, setCreateError] = useState<string | null>(null);
  const [imagesError, setImagesError] = useState<string | null>(null);

  const uploadImages = useCallback(
    async (listingId: string, images: File[]): Promise<boolean> => {
      if (images.length === 0) {
        return true;
      }

      setIsUploadingImages(true);
      setProgress(0);
      setImagesError(null);

      try {
        await uploadListingImages(listingId, images, setProgress);
        queryClient.invalidateQueries({
          queryKey: queryKeys.listings.detail(listingId),
        });
        return true;
      } catch (error) {
        setImagesError(
          getApiErrorMessage(
            error,
            "Объявление создано, но фото загрузить не удалось.",
          ),
        );
        return false;
      } finally {
        setIsUploadingImages(false);
        setProgress(0);
      }
    },
    [queryClient],
  );

  const submit = useCallback(
    async (
      data: CreateListingRequest,
      images: File[],
    ): Promise<CreateListingSubmitResult | null> => {
      setIsCreating(true);
      setCreateError(null);
      setImagesError(null);

      let created: ListingDetailsDto;

      try {
        created = await createListing(data);
      } catch (error) {
        setCreateError(
          getApiErrorMessage(error, "Не удалось создать объявление."),
        );
        return null;
      } finally {
        setIsCreating(false);
      }

      if (!created?.id) {
        setCreateError("Сервер не вернул id созданного объявления.");
        return null;
      }

      const listingId = created.id;
      setListing(created);
      queryClient.invalidateQueries({ queryKey: queryKeys.listings.all() });

      const imagesUploaded = await uploadImages(listingId, images);

      return { listing: created, imagesUploaded };
    },
    [queryClient, uploadImages],
  );

  const retryImagesUpload = useCallback(
    async (images: File[]): Promise<boolean> => {
      if (!listing?.id) {
        return false;
      }

      return uploadImages(listing.id, images);
    },
    [listing, uploadImages],
  );

  const reset = useCallback(() => {
    setListing(null);
    setCreateError(null);
    setImagesError(null);
    setProgress(0);
  }, []);

  return {
    submit,
    retryImagesUpload,
    listing,
    listingId: listing?.id ?? null,
    isCreating,
    isUploadingImages,
    progress,
    createError,
    imagesError,
    reset,
  };
}
