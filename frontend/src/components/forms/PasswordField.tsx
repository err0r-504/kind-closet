import { useState, type ComponentProps } from "react";

import passwordHidden from "@/assets/icons/password-hidden.svg";
import passwordVisible from "@/assets/icons/password-visible.svg";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PasswordFieldProps = Omit<ComponentProps<"input">, "type"> & {
  label: string;
  error?: string;
};

function PasswordField({
  label,
  error,
  id,
  className,
  ...props
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel
        htmlFor={id}
        className="text-base font-semibold text-foreground"
      >
        {label}
      </FieldLabel>

      <div className="relative">
        <Input
          id={id}
          type={isVisible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          className={cn(
            "h-11 rounded-auth-field px-4 pr-12 text-base placeholder:text-input-foreground/60",
            className,
          )}
          {...props}
        />

        <button
          type="button"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-label={isVisible ? "Скрыть пароль" : "Показать пароль"}
          className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <img
            src={isVisible ? passwordVisible : passwordHidden}
            alt=""
            className="size-6"
          />
        </button>
      </div>

      <FieldError errors={error ? [{ message: error }] : undefined} />
    </Field>
  );
}

export { PasswordField };
export type { PasswordFieldProps };
