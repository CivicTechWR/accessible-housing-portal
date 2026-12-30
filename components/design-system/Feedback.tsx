import type { ReactNode } from "react";
import {
  Alert02Icon,
  AlertCircleIcon,
  CheckmarkCircle02Icon,
  InformationCircleIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { AlertBanner } from "@/components/ui/alert-banner";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const colours = {
  success: "bg-success text-success-foreground",
  info: "bg-info text-info-foreground",
  warning: "bg-warning text-warning-foreground",
  error: "bg-error text-error-foreground",
  neutral: "bg-muted text-muted-foreground",
};

export function StatusBadge({
  tone,
  children,
}: {
  tone: keyof typeof colours;
  children: ReactNode;
}) {
  return (
    <Badge
      className={cn(
        "h-auto rounded-sm px-2 py-1 text-xs font-semibold whitespace-normal",
        colours[tone],
      )}
    >
      {children}
    </Badge>
  );
}

const icons = {
  info: InformationCircleIcon,
  success: CheckmarkCircle02Icon,
  warning: Alert02Icon,
  error: AlertCircleIcon,
};

export function Notice({ tone, children }: { tone: keyof typeof icons; children: ReactNode }) {
  return (
    <AlertBanner
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-lg border-transparent text-base",
        colours[tone],
      )}
    >
      <HugeiconsIcon icon={icons[tone]} className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div>{children}</div>
    </AlertBanner>
  );
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-40" />
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}

export function PageMessage({
  title,
  children,
  action,
  error = false,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  error?: boolean;
}) {
  return (
    <EmptyState className="grid justify-items-center gap-3 rounded-xl bg-card p-6 text-base">
      <div role={error ? "alert" : undefined}>
        <h2 className="mb-2 text-foreground">{title}</h2>
        {children}
      </div>
      {action}
    </EmptyState>
  );
}
