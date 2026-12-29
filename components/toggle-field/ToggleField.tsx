import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Field, FieldTitle } from "@/components/ui/field";
import { type ComponentProps, useId } from "react";
import { cn } from "@/lib/utils";

export type ToggleFieldProps = {
  title: string;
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
  const titleId = useId();
  const descriptionId = description ? `${titleId}-description` : undefined;
  const publicTextId = publicText ? `${titleId}-public-text` : undefined;
  const describedBy = [descriptionId, publicTextId].filter(Boolean).join(" ");

  return (
    <Field role="presentation" className={className}>
      <div className={cn("mb-1 grid gap-1.5 leading-none", titleWrapperClassName)}>
        <FieldTitle id={titleId} className={cn("leading-none", labelClassName)}>
          {title}
        </FieldTitle>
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
      <ToggleGroup
        type="single"
        aria-labelledby={titleId}
        aria-describedby={describedBy || undefined}
        variant={variant}
        value={value ?? ""}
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
