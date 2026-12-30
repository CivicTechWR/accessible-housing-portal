"use client";

import type { ReactNode, Ref } from "react";
import { Search01Icon, UniversalAccessIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AccessibilityChips } from "./Accessibility";
import { FilterButton } from "./Actions";
import { Surface } from "./Layout";

export function ListingSummaryCard({
  name,
  rent,
  facts,
  location,
  features,
  photo,
  action,
}: {
  name: string;
  rent: string;
  facts: string;
  location: string;
  features: readonly string[];
  photo: ReactNode;
  action: ReactNode;
}) {
  return (
    <Surface className="gap-0 p-0 sm:p-0">
      {photo}
      <div className="flex flex-1 flex-col gap-1 p-4 sm:p-5">
        <h2 className="text-lg font-semibold wrap-anywhere">{name}</h2>
        <p className="text-2xl font-bold">
          {rent}
          <span className="text-label font-normal text-muted-foreground">/mo</span>
        </p>
        <p className="text-label">{facts}</p>
        <p className="text-sm text-muted-foreground">{location}</p>
        <div className="mt-2 mb-3">
          <AccessibilityChips features={features} />
        </div>
        <div className="mt-auto grid">{action}</div>
      </div>
    </Surface>
  );
}

export function SearchControls({
  query,
  onQueryChange,
  inputRef,
  accessibilityCount,
  children,
}: {
  query: string;
  inputRef?: Ref<HTMLInputElement>;
  onQueryChange: (query: string) => void;
  accessibilityCount: number;
  children: ReactNode;
}) {
  return (
    <div role="search" aria-label="Listings" className="flex flex-wrap gap-3">
      <div className="relative min-w-0 flex-1 basis-60">
        <HugeiconsIcon
          icon={Search01Icon}
          aria-hidden
          className="pointer-events-none absolute top-3 left-3 size-5 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          type="search"
          aria-label="City, address or building"
          placeholder="City, address or building"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          className="pl-10!"
        />
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <FilterButton count={accessibilityCount} accessibility>
            <HugeiconsIcon icon={UniversalAccessIcon} aria-hidden className="size-5" />
            Accessibility
          </FilterButton>
        </PopoverTrigger>
        <PopoverContent
          aria-label="Accessibility filters"
          align="end"
          collisionPadding={12}
          className="max-h-(--radix-popover-content-available-height) w-80 max-w-(--radix-popover-content-available-width) gap-1 overflow-y-auto p-4 text-base"
        >
          <h2 className="text-lg font-semibold">Accessibility features</h2>
          {children}
        </PopoverContent>
      </Popover>
    </div>
  );
}

type ListingRow = {
  id: string;
  name: string;
  status: ReactNode;
  action: ReactNode;
};

export function ListingTable({ rows, caption }: { rows: readonly ListingRow[]; caption: string }) {
  return (
    <Surface className="p-1 sm:p-2">
      <Table className="text-label">
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">Listing</TableHead>
            <TableHead scope="col">Status</TableHead>
            <TableHead scope="col" className="text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableHead scope="row" className="py-3 wrap-anywhere whitespace-normal">
                {row.name}
              </TableHead>
              <TableCell className="whitespace-normal">{row.status}</TableCell>
              <TableCell className="w-16 text-right">{row.action}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Surface>
  );
}
