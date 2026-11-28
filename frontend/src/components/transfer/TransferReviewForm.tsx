import { useState } from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useCreateReviewMutation } from "@/hooks/useTransfers";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { cn } from "@/lib/utils";
import {
  REVIEW_COMMENT_MAX,
  REVIEW_RATING_MAX,
  reviewSchema,
  type ReviewFormValues,
} from "@/lib/validation/review";

type TransferReviewFormProps = {
  transferId: string;
  partnerId?: string;
  partnerName?: string;
  onSuccess?: () => void;
};

function TransferReviewForm({
  transferId,
  partnerId,
  partnerName,
  onSuccess,
}: TransferReviewFormProps) {
  const createReview = useCreateReviewMutation();
  const [hovered, setHovered] = useState(0);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createReview.mutateAsync({
        transferId,
        partnerId,
        data: {
          rating: values.rating,
          comment: values.comment?.trim() ? values.comment.trim() : null,
        },
      });

      toast.success("Спасибо за отзыв!");
      reset({ rating: 0, comment: "" });
      onSuccess?.();
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось отправить отзыв. Попробуйте ещё раз.",
        ),
      );
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Controller
        control={control}
        name="rating"
        render={({ field }) => (
          <Field data-invalid={Boolean(errors.rating)}>
            <FieldLabel className="text-base font-semibold text-foreground">
              Оценка
            </FieldLabel>

            <div
              role="radiogroup"
              aria-label="Оценка"
              className="flex items-center gap-1"
            >
              {Array.from(
                { length: REVIEW_RATING_MAX },
                (_, index) => index + 1,
              ).map((value) => {
                const active = (hovered || field.value) >= value;

                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={field.value === value}
                    aria-label={`${value} из ${REVIEW_RATING_MAX}`}
                    onMouseEnter={() => setHovered(value)}
                    onMouseLeave={() => setHovered(0)}
                    onFocus={() => setHovered(value)}
                    onBlur={() => setHovered(0)}
                    onClick={() => field.onChange(value)}
                    className="rounded-full p-1 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-[#CDB894]"
                  >
                    <Star
                      className={cn(
                        "size-7",
                        active
                          ? "fill-[#E9B949] text-[#E9B949]"
                          : "text-[#CDB894]",
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <FieldError
              errors={
                errors.rating ? [{ message: errors.rating.message }] : undefined
              }
            />
          </Field>
        )}
      />

      <Field data-invalid={Boolean(errors.comment)}>
        <FieldLabel
          htmlFor="review-comment"
          className="text-base font-semibold text-foreground"
        >
          Комментарий{" "}
          <span className="font-normal text-muted-foreground">
            (необязательно)
          </span>
        </FieldLabel>

        <Textarea
          id="review-comment"
          rows={4}
          maxLength={REVIEW_COMMENT_MAX}
          placeholder={
            partnerName
              ? `Расскажите, как прошла передача с ${partnerName}`
              : "Расскажите, как прошла передача"
          }
          aria-invalid={Boolean(errors.comment)}
          {...register("comment")}
        />

        <FieldError
          errors={
            errors.comment ? [{ message: errors.comment.message }] : undefined
          }
        />
      </Field>

      <Button
        type="submit"
        variant="green"
        size="lg"
        disabled={createReview.isPending}
        className="h-10 w-full text-sm font-semibold sm:w-auto sm:self-end sm:px-6"
      >
        {createReview.isPending ? "Отправляем…" : "Отправить отзыв"}
      </Button>
    </form>
  );
}

export { TransferReviewForm };
export type { TransferReviewFormProps };
