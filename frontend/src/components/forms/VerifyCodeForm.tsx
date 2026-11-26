import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthField } from "@/components/forms/AuthField";
import { AuthFormTitle } from "@/components/forms/AuthFormTitle";
import { AuthLink } from "@/components/forms/AuthLink";
import { Button } from "@/components/ui/button";
import {
  verifyCodeSchema,
  type VerifyCodeFormValues,
} from "@/lib/validation/auth";

function VerifyCodeForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VerifyCodeFormValues>({
    resolver: zodResolver(verifyCodeSchema),
    defaultValues: { code: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(() => {
    toast.info(
      "Код введён корректно. Подтверждение станет доступно после подключения эндпоинта.",
    );
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <AuthFormTitle>Введите код с указанной почты</AuthFormTitle>

      <AuthField
        id="verify-code"
        label="Код из письма"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="Введите код"
        error={errors.code?.message}
        {...register("code")}
      />

      <div className="flex flex-col gap-3">
        <Button
          type="submit"
          variant="blue"
          size="lg"
          disabled={isSubmitting}
          className="h-11 w-full text-base font-semibold"
        >
          Подтвердить
        </Button>

        <AuthLink to="/login">Вернуться ко входу</AuthLink>
      </div>
    </form>
  );
}

export { VerifyCodeForm };
