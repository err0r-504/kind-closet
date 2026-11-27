import type { AxiosProgressEvent } from "axios";

export function toUploadPercent(event: AxiosProgressEvent): number {
  const total = event.total ?? event.loaded;

  if (!total) {
    return 0;
  }

  return Math.min(100, Math.round((event.loaded / total) * 100));
}

export function createUploadProgressHandler(
  onProgress?: (progress: number) => void,
): ((event: AxiosProgressEvent) => void) | undefined {
  if (!onProgress) {
    return undefined;
  }

  return (event) => onProgress(toUploadPercent(event));
}
