import { useState } from "react";
import { useMutation } from "@tanstack/react-query";

import { uploadMedia } from "@/api/media";
import type { UploadedMediaDto } from "@/types/api-aliases";

export function useMediaUpload() {
  const [progress, setProgress] = useState(0);

  const mutation = useMutation<UploadedMediaDto[], Error, File[]>({
    mutationFn: (files) => uploadMedia(files, setProgress),
    onMutate: () => setProgress(0),
    onSettled: () => setProgress(0),
  });

  return { ...mutation, progress };
}
