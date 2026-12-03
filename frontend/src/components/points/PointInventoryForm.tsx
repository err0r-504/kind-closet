import { useMemo, useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { PackageCheck, PackageMinus } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useCategoriesQuery } from "@/hooks/useCategories";
import {
  useAcceptInventoryMutation,
  useIssueInventoryMutation,
  type InventoryOperationKind,
} from "@/hooks/usePointInventory";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { cn } from "@/lib/utils";
import {
  EMPTY_POINT_INVENTORY_VALUES,
  INVENTORY_ITEMS_MAX,
  INVENTORY_WEIGHT_MAX,
  pointInventorySchema,
  type PointInventoryFormValues,
} from "@/lib/validation/pointInventory";
import type {
  CategoryDto,
  InventoryOperationRequest,
} from "@/types/api-aliases";

type PointInventoryFormProps = {
  pointId: string;
  className?: string;
};

type CategoryOption = {
  id: number;
  label: string;
};

function buildCategoryOptions(categories: CategoryDto[]): CategoryOption[] {
  const options: CategoryOption[] = [];

  const walk = (items: CategoryDto[], depth: number) => {
    for (const item of items) {
      if (item.id !== undefined && item.name) {
        options.push({ id: item.id, label: `${"— ".repeat(depth)}${item.name}` });
      }

      if (item.subCategories) {
        walk(item.subCategories, depth + 1);
      }
    }
  };

  walk(categories, 0);

  return options;
}

function PointInventoryForm({ pointId, className }: PointInventoryFormProps) {
  const [mode, setMode] = useState<InventoryOperationKind>("accept");

  const categoriesQuery = useCategoriesQuery();
  const acceptMutation = useAcceptInventoryMutation();
  const issueMutation = useIssueInventoryMutation();

  const mutation = mode === "accept" ? acceptMutation : issueMutation;
  const isPending = acceptMutation.isPending || issueMutation.isPending;

  const categoryOptions = useMemo(
    () => buildCategoryOptions(categoriesQuery.data ?? []),
    [categoriesQuery.data],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PointInventoryFormValues>({
    resolver: zodResolver(pointInventorySchema),
    defaultValues: EMPTY_POINT_INVENTORY_VALUES,
    mode: "onTouched",
  });

  const handleModeChange = (nextMode: InventoryOperationKind) => {
    if (nextMode === mode) {
      return;
    }

    setMode(nextMode);
    reset(EMPTY_POINT_INVENTORY_VALUES);
  };

  const onSubmit = handleSubmit(async (values) => {
    const weight = values.weightKg.trim();
    const clientUserId = values.clientUserId.trim();

    const payload: InventoryOperationRequest = {
      categoryId: Number(values.categoryId),
      itemsCount: Number(values.itemsCount),
      weightKg: weight === "" ? undefined : Number(weight),
      clientUserId: clientUserId === "" ? null : clientUserId,
    };

    try {
      await mutation.mutateAsync({ pointId, data: payload });

      toast.success(
        mode === "accept" ? "Приём вещей учтён" : "Выдача вещей учтена",
      );
      reset(EMPTY_POINT_INVENTORY_VALUES);
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось сохранить операцию. Попробуйте ещё раз.",
        ),
      );
    }
  });

  const isAccept = mode === "accept";

  return (
    <section
      className={cn(
        "flex flex-col gap-5 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_16px_rgba(0,0,0,0.06)]",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold text-foreground">Учёт вещей</h2>

        <div
          role="group"
          aria-label="Тип операции"
          className="grid w-full grid-cols-2 gap-1 rounded-2xl bg-muted p-1 sm:w-auto"
        >
          <button
            type="button"
            aria-pressed={isAccept}
            onClick={() => handleModeChange("accept")}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894]",
              isAccept
                ? "bg-button-green text-button-green-foreground shadow-button"
                : "text-foreground/70 hover:bg-black/5",
            )}
          >
            <PackageCheck className="size-4" aria-hidden />
            Принять
          </button>

          <button
            type="button"
            aria-pressed={!isAccept}
            onClick={() => handleModeChange("issue")}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#CDB894]",
              !isAccept
                ? "bg-button-blue text-button-blue-foreground shadow-button"
                : "text-foreground/70 hover:bg-black/5",
            )}
          >
            <PackageMinus className="size-4" aria-hidden />
            Выдать
          </button>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-foreground/70">
        {isAccept
          ? "Зафиксируйте вещи, поступившие на точку: категорию, количество и при необходимости вес и клиента."
          : "Зафиксируйте вещи, выданные с точки: категорию, количество и при необходимости вес и получателя."}
      </p>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <Field data-invalid={Boolean(errors.categoryId)}>
          <FieldLabel
            htmlFor="inventory-category"
            className="text-sm font-semibold text-foreground"
          >
            Категория вещей
          </FieldLabel>

          <Select
            id="inventory-category"
            aria-invalid={Boolean(errors.categoryId)}
            {...register("categoryId")}
          >
            <option value="">Выберите категорию…</option>
            {categoryOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </Select>

          <FieldError
            errors={
              errors.categoryId
                ? [{ message: errors.categoryId.message }]
                : undefined
            }
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors.itemsCount)}>
            <FieldLabel
              htmlFor="inventory-items-count"
              className="text-sm font-semibold text-foreground"
            >
              Количество, шт.
            </FieldLabel>

            <Input
              id="inventory-items-count"
              type="number"
              inputMode="numeric"
              min={1}
              max={INVENTORY_ITEMS_MAX}
              step={1}
              placeholder="Например, 3"
              aria-invalid={Boolean(errors.itemsCount)}
              className="h-11 rounded-auth-field px-4 text-base"
              {...register("itemsCount")}
            />

            <FieldError
              errors={
                errors.itemsCount
                  ? [{ message: errors.itemsCount.message }]
                  : undefined
              }
            />
          </Field>

          <Field data-invalid={Boolean(errors.weightKg)}>
            <FieldLabel
              htmlFor="inventory-weight"
              className="text-sm font-semibold text-foreground"
            >
              Вес, кг{" "}
              <span className="font-normal text-muted-foreground">
                (необязательно)
              </span>
            </FieldLabel>

            <Input
              id="inventory-weight"
              type="number"
              inputMode="decimal"
              min={0}
              max={INVENTORY_WEIGHT_MAX}
              step="0.1"
              placeholder="Например, 2.5"
              aria-invalid={Boolean(errors.weightKg)}
              className="h-11 rounded-auth-field px-4 text-base"
              {...register("weightKg")}
            />

            <FieldError
              errors={
                errors.weightKg
                  ? [{ message: errors.weightKg.message }]
                  : undefined
              }
            />
          </Field>
        </div>

        <Field data-invalid={Boolean(errors.clientUserId)}>
          <FieldLabel
            htmlFor="inventory-client"
            className="text-sm font-semibold text-foreground"
          >
            {isAccept ? "Сдающий клиент" : "Получатель"}{" "}
            <span className="font-normal text-muted-foreground">
              (необязательно)
            </span>
          </FieldLabel>

          <Input
            id="inventory-client"
            type="text"
            placeholder="UUID пользователя"
            aria-invalid={Boolean(errors.clientUserId)}
            className="h-11 rounded-auth-field px-4 text-base"
            {...register("clientUserId")}
          />

          <FieldDescription>
            Идентификатор связывает операцию с профилем клиента.
          </FieldDescription>

          <FieldError
            errors={
              errors.clientUserId
                ? [{ message: errors.clientUserId.message }]
                : undefined
            }
          />
        </Field>

        <Button
          type="submit"
          variant={isAccept ? "green" : "blue"}
          size="lg"
          disabled={isPending}
          className="h-11 w-full text-sm font-semibold sm:w-auto sm:self-end sm:px-8"
        >
          {isPending
            ? "Сохраняем…"
            : isAccept
              ? "Учесть приём"
              : "Учесть выдачу"}
        </Button>
      </form>
    </section>
  );
}

export { PointInventoryForm };
export type { PointInventoryFormProps };
