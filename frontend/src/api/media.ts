import type { UploadedMediaDto } from "@/types/api-aliases";
import { createUploadProgressHandler } from "@/lib/uploadProgress";
import { apiClient } from "./client";

const MEDIA_ENDPOINT = "/api/v1/media";

export async function uploadMedia(
  files: File[],
  onProgress?: (progress: number) => void,
): Promise<UploadedMediaDto[]> {
  const formData = new FormData();

  files.forEach((file) => formData.append("files", file));

  const { data } = await apiClient.post<UploadedMediaDto[]>(
    `${MEDIA_ENDPOINT}/upload`,
    formData,
    { onUploadProgress: createUploadProgressHandler(onProgress) },
  );

  return data;
}
