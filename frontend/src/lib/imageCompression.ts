import imageCompression, { type Options } from "browser-image-compression";

export const IMAGE_MAX_DIMENSION = 1600;

export const IMAGE_QUALITY = 0.8;

export const IMAGE_MAX_SIZE_MB = 0.4;

export const MAX_LISTING_IMAGES = 10;

export const MIN_LISTING_IMAGES = 5;

export const IMAGE_ACCEPT_ATTRIBUTE =
  "image/png,image/jpeg,image/webp,image/heic";

export const IMAGE_COMPRESSION_OPTIONS: Options = {
  maxWidthOrHeight: IMAGE_MAX_DIMENSION,
  initialQuality: IMAGE_QUALITY,
  maxSizeMB: IMAGE_MAX_SIZE_MB,
  useWebWorker: true,
};

export function isSupportedImage(file: File): boolean {
  return file.type.startsWith("image/");
}

export async function compressImage(
  file: File,
  options: Options = IMAGE_COMPRESSION_OPTIONS,
): Promise<File> {
  if (!isSupportedImage(file)) {
    return file;
  }

  try {
    return await imageCompression(file, options);
  } catch {
    return file;
  }
}
