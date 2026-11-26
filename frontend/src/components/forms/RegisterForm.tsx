import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { AuthField } from "@/components/forms/AuthField";
import { AuthFormTitle } from "@/components/forms/AuthFormTitle";
import { AuthLink } from "@/components/forms/AuthLink";
import { PasswordField } from "@/components/forms/PasswordField";
import { Button } from "@/components/ui/button";
import { useRegister } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import {
  registerSchema,
  type RegisterFormValues,
} from "@/lib/validation/auth";

function RegisterForm() {
  const navigate = useNavigate();
  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { emailOrPhone: "", password: "", passwordConfirm: "" },
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await registerMutation.mutateAsync({
        emailOrPhone: values.emailOrPhone,
        password: values.password,
      });
      toast.success("Аккаунт создан");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось зарегистрироваться. Попробуйте ещё раз.",
        ),
      );
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <AuthFormTitle>Будем знакомы!</AuthFormTitle>

      <div className="flex flex-col gap-4">
        <AuthField
          id="register-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.emailOrPhone?.message}
          {...register("emailOrPhone")}
        />
        <PasswordField
          id="register-password"
          label="Пароль"
          autoComplete="new-password"
          placeholder="Придумайте пароль"
          error={errors.password?.message}
          {...register("password")}
        />
        <PasswordField
          id="register-password-confirm"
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
          disabled={registerMutation.isPending}
          className="h-11 w-full text-base font-semibold"
        >
          {registerMutation.isPending ? "Создаём аккаунт…" : "Зарегистрироваться"}
        </Button>

        <AuthLink to="/login">У меня есть аккаунт</AuthLink>
      </div>
    </form>
  );
}

export { RegisterForm };
