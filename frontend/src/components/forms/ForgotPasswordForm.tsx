import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthFormTitle } from "@/components/forms/AuthFormTitle";
import { AuthLink } from "@/components/forms/AuthLink";
import { PasswordField } from "@/components/forms/PasswordField";
import { Button } from "@/components/ui/button";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/lib/validation/auth";

function ForgotPasswordForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { password: "", passwordConfirm: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(() => {
    toast.info(
      "Проверьте данные. Восстановление пароля станет доступно после подключения эндпоинта.",
    );
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <AuthFormTitle>Восстановите свой пароль</AuthFormTitle>

      <div className="flex flex-col gap-4">
        <PasswordField
          id="forgot-password"
          label="Пароль"
          autoComplete="new-password"
          placeholder="Придумайте новый пароль"
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordField
          id="forgot-password-confirm"
          label="Подтверждение пароля"
          autoComplete="new-password"
          placeholder="Повторите пароль"
          error={errors.passwordConfirm?.message}
          {...register("passwordConfirm")}
        />
      </div>

      <div className="flex flex-col gap-3">
        <Button
          type="submit"
          variant="blue"
          size="lg"
          disabled={isSubmitting}
          className="h-11 w-full text-base font-semibold"
        >
          Восстановить пароль
        </Button>

        <AuthLink to="/login">Вернуться ко входу</AuthLink>
      </div>
    </form>
  );
}

export { ForgotPasswordForm };
