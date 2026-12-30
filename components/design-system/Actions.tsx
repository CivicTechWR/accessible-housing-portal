"use client";

import type { ComponentProps } from "react";
import { ArrowDown01Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const tones = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  outline: "border-input bg-card text-foreground hover:bg-muted",
  tinted: "bg-accent text-primary-text hover:bg-accent/70",
  inverse:
    "bg-primary-foreground text-primary hover:bg-primary-foreground/90 focus-visible:outline-primary-foreground!",
  danger: "border-destructive bg-card text-destructive hover:bg-error",
  overlay: "bg-card text-foreground shadow-floating hover:bg-muted focus-visible:ring-card",
};

type ButtonProps = Omit<ComponentProps<typeof Button>, "variant" | "size"> & {
  tone?: keyof typeof tones;
};

export function ActionButton({
  tone = "primary",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <Button
      type={props.asChild ? undefined : type}
      className={cn(
        "h-auto min-h-11 min-w-11 shrink gap-2 rounded-lg px-4 py-2 text-base whitespace-normal shadow-surface",
        tones[tone],
        "disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none",
        className,
      )}
      {...props}
    />
  );
}

/** Count the selected options, not the number of matching listings. */
export function FilterButton({
  count,
  accessibility = false,
  children,
  className,
  ...props
}: Omit<ButtonProps, "tone" | "asChild"> & { count: number; accessibility?: boolean }) {
  const active = count > 0;
  return (
    <ActionButton
      tone={active ? "tinted" : "outline"}
      className={cn(
        active &&
          accessibility &&
          "border-signal bg-signal-soft text-signal-soft-foreground hover:bg-signal-soft",
        className,
      )}
      {...props}
    >
      {children}
      {active && (
        <span
          className={cn(
            "rounded-md px-2",
            accessibility
              ? "bg-signal text-signal-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          {count}
          <span className="sr-only"> selected</span>
        </span>
      )}
      <HugeiconsIcon icon={ArrowDown01Icon} className="size-4" aria-hidden />
    </ActionButton>
  );
}

export function IconButton({
  label,
  className,
  tone = "outline",
  ...props
}: ButtonProps & { label: string }) {
  return (
    <ActionButton
      {...props}
      aria-label={label}
      title={label}
      tone={tone}
      className={cn("size-11 shrink-0 p-0", className)}
    />
  );
}

export function TextLink({ className, ...props }: ComponentProps<"a">) {
  return (
    <a
      className={cn(
        "rounded-sm text-primary-text underline underline-offset-4 hover:decoration-2",
        className,
      )}
      {...props}
    />
  );
}

type MenuAction = {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  destructive?: boolean;
};

export function ActionMenu({ label, actions }: { label: string; actions: readonly MenuAction[] }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <IconButton label={label}>
          <HugeiconsIcon icon={MoreHorizontalIcon} className="size-5" aria-hidden />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        {actions.map(({ label, destructive, ...action }) => (
          <DropdownMenuItem
            key={label}
            variant={destructive ? "destructive" : "default"}
            {...action}
          >
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
