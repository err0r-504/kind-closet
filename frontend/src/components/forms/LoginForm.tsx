import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

import { AuthField } from "@/components/forms/AuthField";
import { AuthFormTitle } from "@/components/forms/AuthFormTitle";
import { AuthLink } from "@/components/forms/AuthLink";
import { PasswordField } from "@/components/forms/PasswordField";
import { Button } from "@/components/ui/button";
import { useLogin } from "@/hooks/useAuth";
import { getApiErrorMessage } from "@/lib/getApiErrorMessage";
import { loginSchema, type LoginFormValues } from "@/lib/validation/auth";

type LocationState = { from?: string } | null;

function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { emailOrPhone: "", password: "" },
    mode: "onTouched",
  });

  const redirectTo = (location.state as LocationState)?.from ?? "/";

  const onSubmit = handleSubmit(async (values) => {
    try {
      await loginMutation.mutateAsync(values);
      toast.success("Вы вошли в аккаунт");
      navigate(redirectTo, { replace: true });
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Не удалось войти. Проверьте данные и попробуйте снова.",
        ),
      );
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <AuthFormTitle>Войдите в ваш аккаунт</AuthFormTitle>

      <div className="flex flex-col gap-4">
        <AuthField
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.emailOrPhone?.message}
          {...register("emailOrPhone")}
        />
        <PasswordField
          id="login-password"
          label="Пароль"
          autoComplete="current-password"
          placeholder="Введите пароль"
          error={errors.password?.message}
          {...register("password")}
        />
      </div>

      <div className="flex flex-col gap-3">
        <Button
          type="submit"
          variant="green"
          size="lg"
          disabled={loginMutation.isPending}
          className="h-11 w-full text-base font-semibold"
        >
          {loginMutation.isPending ? "Входим…" : "Войти"}
        </Button>

        <div className="flex flex-col items-start gap-2">
          <AuthLink to="/forgot-password">Забыл пароль</AuthLink>
          <AuthLink to="/register">У меня нет аккаунта</AuthLink>
        </div>
      </div>
    </form>
  );
}

export { LoginForm };
