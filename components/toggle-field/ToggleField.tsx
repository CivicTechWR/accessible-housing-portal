import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Field, FieldLabel } from "@/components/ui/field";
import { ComponentProps, useId } from "react";
import { cn } from "@/lib/utils";

export type ToggleFieldProps = {
  title?: string;
  description?: string;
  publicText?: string;
  options: {
    value: string;
    label: string;
  }[];
  value: string | undefined | null;
  onValueChange: (value: string) => void;
  allowEmpty?: boolean;
  variant?: ComponentProps<typeof ToggleGroup>["variant"];
  className?: string;
  titleWrapperClassName?: string;
  labelClassName?: string;
  groupClassName?: string;
  itemClassName?: string;
};

export function ToggleField({
  title,
  description,
  publicText,
  options,
  value,
  onValueChange,
  allowEmpty,
  variant,
  className,
  titleWrapperClassName,
  labelClassName,
  groupClassName,
  itemClassName,
}: ToggleFieldProps) {
  const labelId = useId();
  const descriptionId = useId();
  const publicTextId = useId();
  const describedByIds = [
    description ? descriptionId : null,
    publicText ? publicTextId : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Field className={className}>
      {title && (
        <div className={cn("mb-1 grid gap-1.5 leading-none", titleWrapperClassName)}>
          <FieldLabel id={labelId} className={cn("font-medium leading-none", labelClassName)}>
            {title}
          </FieldLabel>
          {description && (
            <p id={descriptionId} className="text-sm text-foreground whitespace-pre-line">
              {description}
            </p>
          )}
          {publicText && (
            <blockquote
              id={publicTextId}
              className="text-xs leading-snug text-foreground/75 whitespace-pre-line before:content-['“'] after:content-['”']"
            >
              {publicText}
            </blockquote>
          )}
        </div>
      )}
      <ToggleGroup
        type="single"
        variant={variant}
        value={value ?? ""}
        aria-labelledby={title ? labelId : undefined}
        aria-describedby={title && describedByIds ? describedByIds : undefined}
        onValueChange={(val) => {
          if (val) {
            onValueChange(val);
          } else if (allowEmpty) {
            onValueChange("");
          }
        }}
        className={cn("justify-start", groupClassName)}
      >
        {options.map((option) => (
          <ToggleGroupItem
            key={option.value}
            value={option.value}
            className={cn("border", itemClassName)}
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );
}
