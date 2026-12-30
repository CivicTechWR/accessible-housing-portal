import type { ComponentProps, ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function Surface({ className, ...props }: ComponentProps<typeof Card>) {
  return (
    <Card
      className={cn(
        "min-w-0 rounded-xl border p-4 text-base shadow-surface ring-0 sm:p-5",
        className,
      )}
      {...props}
    />
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 flex-1 basis-72">
        <h1 className="wrap-anywhere">{title}</h1>
        {description && (
          <p className="mt-2 max-w-prose text-lead text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

export function PageNav({
  label,
  links,
}: {
  label: string;
  links: readonly { href: string; label: string; current?: boolean; target?: string }[];
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-x-5 border-b">
      {links.map((link) => (
        <a
          key={link.href}
          href={link.href}
          target={link.target}
          aria-current={link.current ? "page" : undefined}
          className="inline-flex min-h-11 items-center border-b-2 border-transparent text-label font-medium text-muted-foreground hover:text-foreground aria-[current=page]:border-primary-text aria-[current=page]:text-primary-text"
        >
          {link.label}
        </a>
      ))}
    </nav>
  );
}

export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="min-w-0 space-y-4">
      <legend className="text-lg font-semibold">{title}</legend>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      {children}
    </fieldset>
  );
}
