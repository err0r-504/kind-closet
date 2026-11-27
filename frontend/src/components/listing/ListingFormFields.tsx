import type { ComponentProps, ReactNode } from "react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type FormFieldOption = {
  value: string | number;
  label: string;
};

type SectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

function ListingFormSection({ title, description, children }: SectionProps) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-[#EDE4D8] bg-background p-5 shadow-[0px_4px_20px_rgba(0,0,0,0.06)]">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>

      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

type TextFieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string;
  hint?: string;
};

function ListingTextField({
  label,
  error,
  hint,
  id,
  className,
  ...props
}: TextFieldProps) {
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
        className={cn("h-11 rounded-auth-field px-4 text-base", className)}
        {...props}
      />

      {hint && !error && <FieldDescription>{hint}</FieldDescription>}
      <FieldError errors={error ? [{ message: error }] : undefined} />
    </Field>
  );
}

type TextareaFieldProps = ComponentProps<"textarea"> & {
  label: string;
  error?: string;
  hint?: string;
};

function ListingTextareaField({
  label,
  error,
  hint,
  id,
  className,
  ...props
}: TextareaFieldProps) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel
        htmlFor={id}
        className="text-base font-semibold text-foreground"
      >
        {label}
      </FieldLabel>

      <Textarea
        id={id}
        aria-invalid={Boolean(error)}
        className={cn(
          "min-h-28 rounded-auth-field px-4 py-3 text-base",
          className,
        )}
        {...props}
      />

      {hint && !error && <FieldDescription>{hint}</FieldDescription>}
      <FieldError errors={error ? [{ message: error }] : undefined} />
    </Field>
  );
}

type SelectFieldProps = ComponentProps<"select"> & {
  label: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  options: readonly FormFieldOption[];
};

function ListingSelectField({
  label,
  error,
  hint,
  placeholder,
  options,
  id,
  className,
  ...props
}: SelectFieldProps) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel
        htmlFor={id}
        className="text-base font-semibold text-foreground"
      >
        {label}
      </FieldLabel>

      <Select
        id={id}
        aria-invalid={Boolean(error)}
        className={className}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={String(option.value)} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      {hint && !error && <FieldDescription>{hint}</FieldDescription>}
      <FieldError errors={error ? [{ message: error }] : undefined} />
    </Field>
  );
}

export {
  ListingFormSection,
  ListingTextField,
  ListingTextareaField,
  ListingSelectField,
};
