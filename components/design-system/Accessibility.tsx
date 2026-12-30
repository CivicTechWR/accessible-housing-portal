import type { ReactNode } from "react";
import { UniversalAccessIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "@/lib/utils";

export function AccessibilityMark() {
  return (
    <span className="inline-flex shrink-0 rounded-lg bg-signal p-2 text-signal-foreground">
      <HugeiconsIcon icon={UniversalAccessIcon} strokeWidth={2} aria-hidden />
    </span>
  );
}

export function AccessibilitySection({
  children,
  title = "Accessibility features",
}: {
  children: ReactNode;
  title?: string;
}) {
  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-surface">
      <div className="tactile-strip h-2" />
      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-3">
          <AccessibilityMark />
          <h2>{title}</h2>
        </div>
        {children}
      </div>
    </section>
  );
}

export function AccessibilityChip({
  children,
  icon = true,
}: {
  children: ReactNode;
  icon?: boolean;
}) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-signal-soft px-2 py-1 text-sm font-medium text-signal-soft-foreground">
      {icon && (
        <HugeiconsIcon
          icon={UniversalAccessIcon}
          strokeWidth={2.25}
          className="size-4 shrink-0"
          aria-hidden
        />
      )}
      <span className="wrap-anywhere">{children}</span>
    </span>
  );
}

/** Pass only features identified as accessibility features by the listing data. */
export function AccessibilityChips({
  features,
  visible = 1,
}: {
  features: readonly string[];
  visible?: 1 | 2 | 3;
}) {
  if (!features.length)
    return (
      <span className="inline-flex rounded-md bg-muted px-2 py-1 text-sm text-muted-foreground">
        No accessibility info
      </span>
    );
  const more = features.slice(visible);
  const row = "flex min-w-0 flex-wrap items-center gap-2";
  return (
    <div className={row}>
      {features.slice(0, visible).map((name, index) => (
        <AccessibilityChip key={name} icon={index === 0}>
          {name}
        </AccessibilityChip>
      ))}
      {more.length > 0 && (
        <details className="group min-w-0 open:w-full">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-md text-sm font-medium text-primary-text underline underline-offset-4 [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">
              +{more.length} more<span className="sr-only"> accessibility features</span>
            </span>
            <span className="hidden group-open:inline">Show less</span>
          </summary>
          <div className={cn(row, "mt-1")}>
            {more.map((name) => (
              <AccessibilityChip key={name} icon={false}>
                {name}
              </AccessibilityChip>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
