import { useEffect, useState } from "react";

import { Dialog } from "@base-ui/react/dialog";
import { zodResolver } from "@hookform/resolvers/zod";
import { X as XIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthField } from "@/components/forms/AuthField";
import {
  ImageUploader,
  type ImageUploadItem,
} from "@/components/listing/ImageUploader";
import { Button } from "@/components/ui/button";
import { useCurrentUser, useUpdateProfile } from "@/hooks/useAuth";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import {
  PROFILE_CITY_MAX,
  PROFILE_NAME_MAX,
  profileSchema,
  type ProfileFormValues,
} from "@/lib/validation/profile";
import type { UpdateProfileRequest } from "@/types/api-aliases";

type ProfileEditDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function ProfileEditDialog({ open, onOpenChange }: ProfileEditDialogProps) {
  const { data: profile } = useCurrentUser();
  const mediaUpload = useMediaUpload();
  const updateProfile = useUpdateProfile();

  const [avatarItems, setAvatarItems] = useState<ImageUploadItem[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", city: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    reset({
      name: profile?.name ?? "",
      city: profile?.city ?? "",
    });
  }, [open, profile?.name, profile?.city, reset]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setAvatarItems([]);
    }

    onOpenChange(nextOpen);
  };

  const isPending = updateProfile.isPending || mediaUpload.isPending;

  const onSubmit = handleSubmit(async (values) => {
    try {
      let avatarObjectKey = profile?.avatarObjectKey ?? null;

      if (avatarItems.length > 0) {
        const uploaded = await mediaUpload.mutateAsync(
          avatarItems.map((item) => item.file),
        );

        avatarObjectKey = uploaded[0]?.originalObjectKey ?? avatarObjectKey;
      }

      const payload: UpdateProfileRequest = {
        name: values.name,
        city: values.city?.trim() ? values.city : null,
        avatarObjectKey,
      };

      await updateProfile.mutateAsync(payload);

      toast.success("Профиль обновлён");
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось сохранить профиль. Попробуйте ещё раз.",
        ),
      );
    }
  });

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[100] bg-[#333333]/80" />

        <Dialog.Viewport className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto p-4">
          <Dialog.Popup className="relative my-auto w-full max-w-[520px] rounded-[20px] bg-[#F7EFE4] p-6 shadow-[0px_20px_60px_rgba(0,0,0,0.35)] outline-none">
            <Dialog.Close
              aria-label="Закрыть"
              className="absolute top-3 right-3 z-20 flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-[#CDB894] outline-none"
            >
              <XIcon className="size-5" />
            </Dialog.Close>

            <form
              onSubmit={onSubmit}
              noValidate
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-1 pr-8">
                <Dialog.Title className="text-xl leading-tight font-bold text-foreground">
                  Редактировать профиль
                </Dialog.Title>
                <p className="text-sm text-foreground/70">
                  Имя и город видны другим участникам в объявлениях и передачах.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <AuthField
                  id="profile-name"
                  label="Имя"
                  type="text"
                  autoComplete="name"
                  placeholder="Как вас зовут"
                  maxLength={PROFILE_NAME_MAX}
                  error={errors.name?.message}
                  {...register("name")}
                />

                <AuthField
                  id="profile-city"
                  label="Город"
                  type="text"
                  autoComplete="address-level2"
                  placeholder="Например, Москва"
                  maxLength={PROFILE_CITY_MAX}
                  error={errors.city?.message}
                  {...register("city")}
                />

                <ImageUploader
                  items={avatarItems}
                  onChange={setAvatarItems}
                  maxCount={1}
                  minCount={0}
                  disabled={isPending}
                  isUploading={mediaUpload.isPending}
                  uploadProgress={mediaUpload.progress}
                  label="Аватар"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <Button
                  type="button"
                  variant="gray"
                  size="lg"
                  disabled={isPending}
                  onClick={() => handleOpenChange(false)}
                  className="h-10 min-w-[120px] text-sm font-semibold"
                >
                  Отмена
                </Button>
                <Button
                  type="submit"
                  variant="green"
                  size="lg"
                  disabled={isPending}
                  className="h-10 min-w-[160px] text-sm font-semibold"
                >
                  {isPending ? "Сохраняем…" : "Сохранить"}
                </Button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export { ProfileEditDialog };
export type { ProfileEditDialogProps };
