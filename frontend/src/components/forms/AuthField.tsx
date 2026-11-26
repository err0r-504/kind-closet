import type { ComponentProps } from "react";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type AuthFieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string;
};

function AuthField({ label, error, id, className, ...props }: AuthFieldProps) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel
        htmlFor={id}
        className="text-base font-semibold text-foreground"
      >
        {label}
      </FieldLabel>

      <Input
        id={id}
        aria-invalid={Boolean(error)}
        className={cn(
          "h-11 rounded-auth-field px-4 text-base placeholder:text-input-foreground/60",
          className,
        )}
        {...props}
      />

      <FieldError errors={error ? [{ message: error }] : undefined} />
    </Field>
  );
}

export { AuthField };
export type { AuthFieldProps };
