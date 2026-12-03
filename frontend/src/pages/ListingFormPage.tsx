import { useEffect, useMemo, useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import {
  ImageUploader,
  type ImageUploadItem,
} from "@/components/listing/ImageUploader";
import {
  ListingFormSection,
  ListingSelectField,
  ListingTextareaField,
  ListingTextField,
} from "@/components/listing/ListingFormFields";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategoriesQuery } from "@/hooks/useCategories";
import { useExchangePointsQuery } from "@/hooks/useExchangePoints";
import { useCreateListingFlow } from "@/hooks/useCreateListingFlow";
import {
  useDeleteListingImageMutation,
  useListingQuery,
  useUpdateListingMutation,
  useUploadListingImagesMutation,
} from "@/hooks/useListings";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import {
  DEFAULT_EXPIRE_DAYS,
  EXCHANGE_FORMAT_CHARITY,
  EXCHANGE_FORMAT_FREE,
  EXCHANGE_FORMAT_OPTIONS,
  EXCHANGE_FORMAT_POINTS,
  EXPIRE_DAY_PRESETS,
  ITEM_CONDITION_OPTIONS,
  LISTING_ADDRESS_MAX,
  LISTING_CITY_MAX,
  LISTING_DESCRIPTION_MAX,
  LISTING_DIMENSIONS_MAX,
  LISTING_TITLE_MAX,
  MAX_EXPIRE_DAYS,
  MAX_LISTING_PHOTOS,
  MIN_EXPIRE_DAYS,
  MIN_LISTING_PHOTOS,
  POST_TYPE_OPTIONS,
  createListingFormSchema,
  type ListingFormValues,
} from "@/lib/validation/listing";
import { useAuthStore } from "@/store/authStore";
import type {
  CategoryDto,
  CreateListingRequest,
  ExchangeFormat,
  ExchangePointMarkerDto,
  ItemCondition,
  ListingImageDto,
  PostType,
  UpdateListingRequest,
} from "@/types/api-aliases";

type FormFieldOption = { value: string | number; label: string };

const emptyDefaults: ListingFormValues = {
  postType: POST_TYPE_OPTIONS[0].value,
  categoryId: 0,
  title: "",
  description: "",
  condition: ITEM_CONDITION_OPTIONS[1].value,
  dimensions: "",
  exchangeFormat: EXCHANGE_FORMAT_FREE,
  pointsPrice: 0,
  city: "",
  locationMode: "personal",
  exchangePointId: "",
  address: "",
  latitude: "",
  longitude: "",
  expireDays: DEFAULT_EXPIRE_DAYS,
  images: [],
};

function toNumberOrNull(raw?: string): number | null {
  if (!raw) {
    return null;
  }

  const parsed = Number(raw.replace(",", "."));

  return Number.isFinite(parsed) ? parsed : null;
}

function buildCategoryOptions(
  categories: CategoryDto[] | undefined,
): FormFieldOption[] {
  if (!categories) {
    return [];
  }

  const options: FormFieldOption[] = [];

  for (const category of categories) {
    if (category.id === undefined) {
      continue;
    }

    options.push({
      value: category.id,
      label: category.name ?? "Без названия",
    });

    for (const sub of category.subCategories ?? []) {
      if (sub.id === undefined) {
        continue;
      }

      options.push({
        value: sub.id,
        label: `— ${sub.name ?? "Без названия"}`,
      });
    }
  }

  return options;
}

function buildPointOptions(
  points: ExchangePointMarkerDto[] | undefined,
): FormFieldOption[] {
  if (!points) {
    return [];
  }

  return points
    .filter((point) => Boolean(point.id))
    .map((point) => {
      const details = [point.city, point.address].filter(Boolean).join(", ");

      return {
        value: point.id as string,
        label: [point.title ?? "Пункт обмена", details]
          .filter(Boolean)
          .join(" · "),
      };
    });
}

function sortImages(images: ListingImageDto[] | null | undefined) {
  return [...(images ?? [])].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );
}

function ListingFormSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-5 pb-16">
      <Skeleton className="h-9 w-48 rounded-lg" />
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-64 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function ListingFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isEditMode = Boolean(id);

  const listingQuery = useListingQuery(id ?? "");
  const categoriesQuery = useCategoriesQuery();
  const exchangePointsQuery = useExchangePointsQuery();

  const createFlow = useCreateListingFlow();
  const updateMutation = useUpdateListingMutation();
  const uploadImagesMutation = useUploadListingImagesMutation();
  const deleteImageMutation = useDeleteListingImageMutation();

  const schema = useMemo(
    () => createListingFormSchema(isEditMode ? "edit" : "create"),
    [isEditMode],
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(schema) as Resolver<ListingFormValues>,
    defaultValues: emptyDefaults,
    mode: "onTouched",
  });

  const exchangeFormat = useWatch({ control, name: "exchangeFormat" });
  const locationMode = useWatch({ control, name: "locationMode" });
  const expireDays = useWatch({ control, name: "expireDays" });
  const images = useWatch({ control, name: "images" });

  const [showCustomExpire, setShowCustomExpire] = useState(false);

  const listing = listingQuery.data;

  useEffect(() => {
    if (!isEditMode || !listing) {
      return;
    }

    reset({
      postType: listing.postType ?? emptyDefaults.postType,
      categoryId: listing.categoryId ?? 0,
      title: listing.title ?? "",
      description: listing.description ?? "",
      condition: listing.condition ?? emptyDefaults.condition,
      dimensions: listing.dimensions ?? "",
      exchangeFormat: listing.exchangeFormat ?? EXCHANGE_FORMAT_FREE,
      pointsPrice: listing.pointsPrice ?? 0,
      city: listing.city ?? "",
      locationMode: listing.exchangePointId ? "point" : "personal",
      exchangePointId: listing.exchangePointId ?? "",
      address: listing.address ?? "",
      latitude: listing.latitude != null ? String(listing.latitude) : "",
      longitude: listing.longitude != null ? String(listing.longitude) : "",
      expireDays: DEFAULT_EXPIRE_DAYS,
      images: [],
    });
  }, [isEditMode, listing, reset]);

  const categoryOptions = useMemo(
    () => buildCategoryOptions(categoriesQuery.data),
    [categoriesQuery.data],
  );
  const pointOptions = useMemo(
    () => buildPointOptions(exchangePointsQuery.data),
    [exchangePointsQuery.data],
  );

  const existingImages = useMemo(
    () => sortImages(listing?.images),
    [listing?.images],
  );

  const isUploading = isEditMode
    ? uploadImagesMutation.isPending
    : createFlow.isUploadingImages;
  const uploadProgress = isEditMode
    ? uploadImagesMutation.progress
    : createFlow.progress;

  const imagesError =
    errors.images?.message ??
    (errors.images as { root?: { message?: string } } | undefined)?.root
      ?.message;

  const handleImagesChange = (items: ImageUploadItem[]) => {
    setValue("images", items, { shouldValidate: true, shouldDirty: true });
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!id) {
      return;
    }

    try {
      await deleteImageMutation.mutateAsync({ listingId: id, imageId });
      toast.success("Фото удалено");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Не удалось удалить фото."));
    }
  };

  const submitCreate = async (formValues: ListingFormValues) => {
    const request: CreateListingRequest = {
      categoryId: formValues.categoryId,
      exchangePointId:
        formValues.locationMode === "point"
          ? formValues.exchangePointId || null
          : null,
      title: formValues.title,
      description: formValues.description,
      postType: formValues.postType as PostType,
      condition: formValues.condition as ItemCondition,
      dimensions: formValues.dimensions || null,
      exchangeFormat: formValues.exchangeFormat as ExchangeFormat,
      pointsPrice: formValues.pointsPrice,
      city: formValues.city,
      address: formValues.address || null,
      latitude: toNumberOrNull(formValues.latitude),
      longitude: toNumberOrNull(formValues.longitude),
      expireDays: formValues.expireDays,
    };

    const result = await createFlow.submit(
      request,
      formValues.images.map((item) => item.file),
    );

    if (!result) {
      toast.error(createFlow.createError ?? "Не удалось создать объявление.");
      return;
    }

    if (!result.imagesUploaded) {
      toast.warning("Объявление создано, но фото загрузить не удалось.");
      return;
    }

    toast.success("Объявление опубликовано");
    navigate(`/listings/${result.listing.id}`);
  };

  const submitUpdate = async (formValues: ListingFormValues) => {
    if (!id) {
      return;
    }

    const request: UpdateListingRequest = {
      title: formValues.title,
      description: formValues.description,
      condition: formValues.condition as ItemCondition,
      dimensions: formValues.dimensions || null,
      pointsPrice: formValues.pointsPrice,
      city: formValues.city,
      address: formValues.address || null,
      latitude: toNumberOrNull(formValues.latitude),
      longitude: toNumberOrNull(formValues.longitude),
    };

    try {
      await updateMutation.mutateAsync({ id, data: request });

      if (formValues.images.length > 0) {
        await uploadImagesMutation.mutateAsync({
          listingId: id,
          files: formValues.images.map((item) => item.file),
        });
      }

      toast.success("Изменения сохранены");
      navigate(`/listings/${id}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Не удалось сохранить изменения."));
    }
  };

  const onSubmit = handleSubmit(async (formValues) => {
    if (isEditMode) {
      await submitUpdate(formValues);
      return;
    }

    await submitCreate(formValues);
  });

  const isPending =
    isSubmitting ||
    createFlow.isCreating ||
    createFlow.isUploadingImages ||
    updateMutation.isPending ||
    uploadImagesMutation.isPending;

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (isEditMode && listingQuery.isLoading) {
    return <ListingFormSkeleton />;
  }

  if (isEditMode && listingQuery.isError) {
    return (
      <div className="mx-auto flex w-full max-w-[600px] flex-col items-center gap-4 py-24 text-center">
        <p className="text-xl font-bold text-foreground">
          Не удалось загрузить объявление
        </p>
        <Button
          type="button"
          variant="green"
          onClick={() => {
            void listingQuery.refetch();
          }}
          className="h-10 px-6 text-sm font-semibold"
        >
          Повторить
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-5 pb-16">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">
          {isEditMode ? "Редактирование объявления" : "Отдать вещь"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Заполните карточку вещи — это займёт пару минут. Объявление уйдёт на
          модерацию.
        </p>
      </div>

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <ListingFormSection
          title="Что отдаёте"
          description="Расскажите о вещи: что это, в каком она состоянии и какого размера."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <ListingSelectField
              id="listing-post-type"
              label="Тип объявления"
              error={errors.postType?.message}
              options={POST_TYPE_OPTIONS}
              {...register("postType", { valueAsNumber: true })}
            />
            <ListingSelectField
              id="listing-category"
              label="Категория"
              placeholder="Выберите категорию"
              error={errors.categoryId?.message}
              options={categoryOptions}
              {...register("categoryId", { valueAsNumber: true })}
            />
          </div>

          <ListingTextField
            id="listing-title"
            label="Название"
            placeholder="Например, детский велосипед"
            error={errors.title?.message}
            maxLength={LISTING_TITLE_MAX}
            {...register("title")}
          />

          <ListingTextareaField
            id="listing-description"
            label="Описание"
            placeholder="Состояние, особенности, причина передачи…"
            error={errors.description?.message}
            maxLength={LISTING_DESCRIPTION_MAX}
            {...register("description")}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <ListingSelectField
              id="listing-condition"
              label="Состояние"
              error={errors.condition?.message}
              options={ITEM_CONDITION_OPTIONS}
              {...register("condition", { valueAsNumber: true })}
            />
            <ListingTextField
              id="listing-dimensions"
              label="Габариты"
              placeholder="Например, 60×40×30 см"
              error={errors.dimensions?.message}
              maxLength={LISTING_DIMENSIONS_MAX}
              {...register("dimensions")}
            />
          </div>
        </ListingFormSection>

        <ListingFormSection
          title="Как отдаёте"
          description="Выберите формат передачи вещи."
        >
          <ListingSelectField
            id="listing-exchange-format"
            label="Формат обмена"
            error={errors.exchangeFormat?.message}
            options={EXCHANGE_FORMAT_OPTIONS}
            {...register("exchangeFormat", { valueAsNumber: true })}
          />

          {exchangeFormat === EXCHANGE_FORMAT_POINTS && (
            <ListingTextField
              id="listing-points-price"
              label="Цена в баллах"
              type="number"
              min={1}
              inputMode="numeric"
              placeholder="Например, 50"
              error={errors.pointsPrice?.message}
              hint="Сколько баллов вы хотите получить за вещь."
              {...register("pointsPrice", { valueAsNumber: true })}
            />
          )}

          {exchangeFormat === EXCHANGE_FORMAT_CHARITY && (
            <p className="rounded-2xl border border-[#EDE4D8] bg-[#FBF6EE] p-4 text-sm text-foreground/80">
              Вещь передаётся на благотворительной основе — получателю не нужно
              тратить баллы. Расскажите об этом в описании.
            </p>
          )}
        </ListingFormSection>

        <ListingFormSection
          title="Где"
          description="Укажите город и способ передачи вещи."
        >
          <ListingTextField
            id="listing-city"
            label="Город"
            placeholder="Например, Москва"
            error={errors.city?.message}
            maxLength={LISTING_CITY_MAX}
            {...register("city")}
          />

          <fieldset className="flex flex-col gap-3">
            <legend className="text-base font-semibold text-foreground">
              Способ передачи
            </legend>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant={locationMode === "point" ? "green" : "gray"}
                onClick={() =>
                  setValue("locationMode", "point", { shouldValidate: true })
                }
                className="h-10 flex-1 text-sm font-semibold"
              >
                В пункте обмена
              </Button>
              <Button
                type="button"
                variant={locationMode === "personal" ? "green" : "gray"}
                onClick={() =>
                  setValue("locationMode", "personal", { shouldValidate: true })
                }
                className="h-10 flex-1 text-sm font-semibold"
              >
                Передам лично
              </Button>
            </div>
          </fieldset>

          {locationMode === "point" ? (
            <ListingSelectField
              id="listing-exchange-point"
              label="Пункт обмена"
              placeholder="Выберите пункт"
              error={errors.exchangePointId?.message}
              options={pointOptions}
              hint={
                exchangePointsQuery.isLoading
                  ? "Загружаем список пунктов…"
                  : pointOptions.length === 0
                    ? "Доступных пунктов пока нет — выберите личную передачу."
                    : undefined
              }
              {...register("exchangePointId")}
            />
          ) : (
            <ListingTextField
              id="listing-address"
              label="Адрес передачи"
              placeholder="Улица, дом, ориентир"
              error={errors.address?.message}
              maxLength={LISTING_ADDRESS_MAX}
              {...register("address")}
            />
          )}

          <details className="rounded-2xl border border-[#EDE4D8] bg-[#FBF6EE] p-4">
            <summary className="cursor-pointer text-sm font-semibold text-foreground">
              Координаты (необязательно)
            </summary>
            <p className="mt-1 mb-3 text-xs text-muted-foreground">
              Yandex Maps появится позже — пока укажите координаты вручную.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <ListingTextField
                id="listing-latitude"
                label="Широта"
                inputMode="decimal"
                placeholder="55.7558"
                error={errors.latitude?.message}
                {...register("latitude")}
              />
              <ListingTextField
                id="listing-longitude"
                label="Долгота"
                inputMode="decimal"
                placeholder="37.6173"
                error={errors.longitude?.message}
                {...register("longitude")}
              />
            </div>
          </details>
        </ListingFormSection>

        <ListingFormSection
          title="На сколько"
          description="Как долго объявление будет показываться в каталоге."
        >
          <div className="flex flex-wrap gap-2">
            {EXPIRE_DAY_PRESETS.map((preset) => (
              <Button
                key={preset.value}
                type="button"
                variant={
                  !showCustomExpire && expireDays === preset.value
                    ? "green"
                    : "gray"
                }
                onClick={() => {
                  setShowCustomExpire(false);
                  setValue("expireDays", preset.value, {
                    shouldValidate: true,
                  });
                }}
                className="h-10 px-4 text-sm font-semibold"
              >
                {preset.label}
              </Button>
            ))}
            <Button
              type="button"
              variant={showCustomExpire ? "green" : "gray"}
              onClick={() => setShowCustomExpire(true)}
              className="h-10 px-4 text-sm font-semibold"
            >
              Своё
            </Button>
          </div>

          {showCustomExpire && (
            <ListingTextField
              id="listing-expire-days"
              label="Срок в днях"
              type="number"
              min={MIN_EXPIRE_DAYS}
              max={MAX_EXPIRE_DAYS}
              inputMode="numeric"
              error={errors.expireDays?.message}
              hint="От 1 до 365 дней."
              {...register("expireDays", { valueAsNumber: true })}
            />
          )}
        </ListingFormSection>

        <ListingFormSection
          title="Фото"
          description={`От ${MIN_LISTING_PHOTOS} до ${MAX_LISTING_PHOTOS} фото. Первое фото станет обложкой.`}
        >
          {isEditMode && existingImages.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-foreground">
                Загруженные фото ({existingImages.length})
              </span>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
                {existingImages.map((image) => (
                  <li
                    key={image.id}
                    className="relative aspect-square overflow-hidden rounded-[14px] border border-[#EDE4D8] bg-muted/40"
                  >
                    {image.thumbnailUrl || image.originalUrl ? (
                      <img
                        src={image.thumbnailUrl ?? image.originalUrl ?? ""}
                        alt="Фото объявления"
                        className="size-full object-cover"
                      />
                    ) : null}
                    <button
                      type="button"
                      aria-label="Удалить фото"
                      disabled={deleteImageMutation.isPending}
                      onClick={() => {
                        if (image.id) {
                          void handleDeleteImage(image.id);
                        }
                      }}
                      className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full bg-black/45 text-white transition-colors hover:bg-destructive disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ImageUploader
            items={images}
            onChange={handleImagesChange}
            minCount={MIN_LISTING_PHOTOS}
            maxCount={MAX_LISTING_PHOTOS}
            disabled={isPending}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            label={isEditMode ? "Добавить новые фото" : "Фото объявления"}
          />

          {imagesError && (
            <p role="alert" className="text-sm text-destructive">
              {imagesError}
            </p>
          )}

          {isEditMode && (
            <p className="text-xs text-muted-foreground">
              Новые фото загрузятся после сохранения. Существующие можно удалить
              сразу.
            </p>
          )}
        </ListingFormSection>

        {!isEditMode && createFlow.imagesError && createFlow.listingId && (
          <div className="flex flex-col gap-2 rounded-2xl border border-[#E9B949] bg-[#FBF3E2] p-4">
            <p className="text-sm font-semibold text-[#D99A2B]">
              {createFlow.imagesError}
            </p>
            <p className="text-sm text-foreground/80">
              Объявление уже создано — повторите загрузку фото.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="yellow"
                size="sm"
                disabled={createFlow.isUploadingImages}
                onClick={async () => {
                  const uploaded = await createFlow.retryImagesUpload(
                    images.map((item) => item.file),
                  );

                  if (uploaded && createFlow.listingId) {
                    toast.success("Фото загружены");
                    navigate(`/listings/${createFlow.listingId}`);
                    return;
                  }

                  toast.error(
                    createFlow.imagesError ?? "Не удалось загрузить фото.",
                  );
                }}
                className="h-9 px-4 text-sm font-semibold"
              >
                <RotateCcw className="size-4" />
                Повторить загрузку фото
              </Button>
              <Button
                type="button"
                variant="green"
                size="sm"
                onClick={() => navigate(`/listings/${createFlow.listingId}`)}
                className="h-9 px-4 text-sm font-semibold"
              >
                Перейти к объявлению
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="gray"
            size="lg"
            disabled={isPending}
            onClick={() =>
              navigate(
                isEditMode && id ? `/listings/${id}` : "/profile/listings",
              )
            }
            className="h-11 px-6 text-sm font-semibold"
          >
            Отмена
          </Button>
          <Button
            type="submit"
            variant="green"
            size="lg"
            disabled={isPending}
            className="h-11 px-8 text-sm font-semibold"
          >
            {isPending && <Loader2 className="size-4 animate-spin" />}
            {isEditMode ? "Сохранить изменения" : "Опубликовать объявление"}
          </Button>
        </div>
      </form>
    </div>
  );
}
