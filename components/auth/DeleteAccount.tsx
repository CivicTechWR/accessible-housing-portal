"use client";

import { useRef, useState, type FormEvent } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

type DeleteAccountProps = {
  /** Shown in place of the button when this account cannot be deleted here. */
  blocker: string | null;
  owned: { properties: number; listings: number };
};

export function DeleteAccount({ blocker, owned }: DeleteAccountProps) {
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
      <h2 className="text-xl font-semibold">Delete account</h2>
      {blocker ? (
        <p className="text-sm text-muted-foreground">{blocker}</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Permanently delete your account and its data.
          </p>
          <DeleteAccountDialog owned={owned} />
        </>
      )}
    </section>
  );
}

function DeleteAccountDialog({ owned }: Pick<DeleteAccountProps, "owned">) {
  const passwordRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; form?: string }>({});

  function changeOpen(nextOpen: boolean) {
    // Closing cannot stop a request that has been sent, so keep the dialog up until it settles.
    if (pending) return;
    setOpen(nextOpen);
    setErrors({});
  }

  function reject(nextErrors: typeof errors) {
    setPending(false);
    setErrors(nextErrors);
    passwordRef.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const password = String(new FormData(event.currentTarget).get("password"));
    if (!password) return reject({ password: "Enter your current password." });
    setPending(true);
    setErrors({});
    try {
      const { error } = await authClient.deleteUser({ password });
      if (!error) {
        // Stays pending until the new page replaces this one.
        window.location.assign("/sign-in?accountDeleted=true");
      } else if (error.code === "INVALID_PASSWORD") {
        reject({ password: "Your current password is incorrect." });
      } else {
        reject({ form: error.message || "Unable to delete your account. Please try again." });
      }
    } catch {
      reject({ form: "Unable to delete your account. Please try again." });
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive">
          Delete account
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              Your account and its data will be permanently deleted. This cannot be undone.
              {owned.properties > 0 &&
                ` This also deletes your ${quantity(owned.properties, "property", "properties")} and ${quantity(owned.listings, "listing", "listings")}, including their photos.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="delete-account-password">Current password</FieldLabel>
            <Input
              ref={passwordRef}
              id="delete-account-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "delete-account-password-error" : undefined}
            />
            <FieldError id="delete-account-password-error">{errors.password}</FieldError>
          </Field>
          <FieldError>{errors.form}</FieldError>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            {/* AlertDialogAction would close the dialog before the password has been checked. */}
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending ? "Deleting..." : "Delete account"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function quantity(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}
