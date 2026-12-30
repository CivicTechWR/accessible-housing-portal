"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldDescription, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";

type FieldProps = { label: string; hint?: string; error?: string; id?: string };

type ControlProps = {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
};

function LabelledField({
  id,
  label,
  hint,
  error,
  children,
}: FieldProps & {
  children: (props: ControlProps) => ReactNode;
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const helpId = hint || error ? controlId + "-help" : undefined;
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor={controlId} className="text-label">
        {label}
      </Label>
      {children({ id: controlId, "aria-invalid": Boolean(error), "aria-describedby": helpId })}
      {error ? (
        <FieldError id={helpId} className="text-sm">
          {error}
        </FieldError>
      ) : (
        hint && (
          <FieldDescription id={helpId} className="text-sm">
            {hint}
          </FieldDescription>
        )
      )}
    </div>
  );
}

export function TextField({
  label,
  hint,
  error,
  id,
  ...props
}: FieldProps & ComponentProps<typeof Input>) {
  return (
    <LabelledField {...{ label, hint, error, id }}>
      {(control) => <Input {...props} {...control} />}
    </LabelledField>
  );
}

export function SelectField({
  label,
  hint,
  error,
  id,
  ...props
}: FieldProps & ComponentProps<typeof NativeSelect>) {
  return (
    <LabelledField {...{ label, hint, error, id }}>
      {(control) => <NativeSelect {...props} {...control} />}
    </LabelledField>
  );
}

export function CheckField({
  label,
  ...props
}: { label: string } & ComponentProps<typeof Checkbox>) {
  return (
    <Label className="min-h-11 cursor-pointer gap-3 text-base font-normal has-disabled:cursor-default has-disabled:text-muted-foreground">
      <Checkbox {...props} />
      {label}
    </Label>
  );
}

export function SwitchField({
  label,
  ...props
}: { label: string } & ComponentProps<typeof Switch>) {
  return (
    <Label className="min-h-11 cursor-pointer justify-between gap-4 text-base font-normal has-disabled:cursor-default has-disabled:text-muted-foreground">
      {label}
      <Switch {...props} />
    </Label>
  );
}

export function RadioField({
  label,
  options,
  ...props
}: ComponentProps<typeof RadioGroup> & {
  label: string;
  options: readonly { label: string; value: string; disabled?: boolean }[];
}) {
  const id = useId();
  return (
    <div>
      <p className="mb-1 text-label font-medium" id={id}>
        {label}
      </p>
      <RadioGroup aria-labelledby={id} className="gap-0" {...props}>
        {options.map(({ label, value, disabled }) => (
          <Label
            className="min-h-11 cursor-pointer gap-3 text-base font-normal has-disabled:text-muted-foreground"
            key={value}
          >
            <RadioGroupItem value={value} disabled={disabled} />
            {label}
          </Label>
        ))}
      </RadioGroup>
    </div>
  );
}
