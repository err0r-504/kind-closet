import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";

import { cn } from "@/lib/utils";

type FilterCheckboxProps = {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
};

function FilterCheckbox({
  id,
  label,
  checked,
  onCheckedChange,
  className,
}: FilterCheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer items-center gap-2.5 text-sm text-foreground/90 select-none",
        className,
      )}
    >
      <CheckboxPrimitive.Root
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value)}
        className={cn(
          "relative flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[5px] border-2 border-[#FFDFB3] bg-transparent transition-colors outline-none",
          "focus-visible:ring-2 focus-visible:ring-[#FFDFB3]/60",
          "disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        <CheckboxPrimitive.Indicator
          data-slot="checkbox-indicator"
          className="block size-[10px] rounded-[3px] bg-[#00ACC1]"
        />
      </CheckboxPrimitive.Root>
      <span>{label}</span>
    </label>
  );
}

export { FilterCheckbox };
export type { FilterCheckboxProps };
