"use client";

import type { ComponentProps, ReactElement, ReactNode } from "react";
import { AlertDialog as AlertDialogPrimitive } from "radix-ui";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ActionButton, IconButton } from "./Actions";

type OverlayProps = {
  trigger: ReactElement;
  title: string;
  description: string;
};

export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
  destructive = false,
}: OverlayProps & {
  confirmLabel: string;
  onConfirm: () => void;
  destructive?: boolean;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className="w-[calc(100%-2rem)] gap-5 p-5">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl font-bold">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-base">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogPrimitive.Cancel asChild>
            <ActionButton tone="outline">Cancel</ActionButton>
          </AlertDialogPrimitive.Cancel>
          <AlertDialogPrimitive.Action asChild>
            <ActionButton tone={destructive ? "danger" : "primary"} onClick={onConfirm}>
              {confirmLabel}
            </ActionButton>
          </AlertDialogPrimitive.Action>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function SidePanel({
  trigger,
  title,
  description,
  children,
  ...props
}: OverlayProps & ComponentProps<typeof Sheet> & { children: ReactNode }) {
  return (
    <Sheet {...props}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent
        showCloseButton={false}
        className="scroll-pt-36 gap-0 text-base data-[side=right]:w-full"
      >
        <SheetHeader className="sticky top-0 z-10 border-b bg-popover p-5 pr-16">
          <SheetTitle className="text-xl font-bold">{title}</SheetTitle>
          <SheetDescription className="text-base">{description}</SheetDescription>
          <SheetClose asChild>
            <IconButton label="Close" className="absolute top-3 right-3">
              <HugeiconsIcon icon={Cancel01Icon} aria-hidden />
            </IconButton>
          </SheetClose>
        </SheetHeader>
        <div className="p-5">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
