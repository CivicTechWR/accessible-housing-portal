"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { AgreementVersions } from "@/lib/auth/agreement-versions";
import { authClient } from "@/lib/auth-client";
import { AuthCard, AuthField } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type AcceptInviteFormProps = {
  token: string;
  email?: string;
  /** The versions the person accepted. The server requires them to activate an invited account. */
  agreementVersions?: AgreementVersions;
};

export function AcceptInviteForm({ token, email, agreementVersions }: AcceptInviteFormProps) {
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirmPassword?: string }>(
    {},
  );
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const password = String(form.get("password"));
    const errors: typeof fieldErrors = {};
    setError("");
    if (password.length < 12 || password.length > 128) {
      errors.password = "Use 12 to 128 characters.";
    }
    if (password !== form.get("confirmPassword")) {
      errors.confirmPassword = "Passwords do not match.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      element.querySelector<HTMLInputElement>(`[name="${Object.keys(errors)[0]}"]`)?.focus();
      return;
    }
    setPending(true);
    setError("");
    try {
      // Better Auth merges this body into the request. A password reset has no versions to send.
      const result = await authClient.resetPassword(
        { token, newPassword: password },
        { body: { agreementVersions } },
      );
      if (result.error) {
        if (["PASSWORD_TOO_SHORT", "PASSWORD_TOO_LONG"].includes(result.error.code ?? "")) {
          setFieldErrors({ password: "Use 12 to 128 characters." });
          element.querySelector<HTMLInputElement>('[name="password"]')?.focus();
        } else setError(result.error.message ?? "This link is unavailable.");
      } else setDone(true);
    } catch {
      setError("Unable to set password. Please try again.");
    } finally {
      setPending(false);
    }
  }
  if (done)
    return (
      <AuthCard title="Password saved" description="Sign in with your new password to continue.">
        <Button asChild size="lg" className="w-full">
          <Link href="/sign-in">Go to sign in</Link>
        </Button>
      </AuthCard>
    );

  return (
    <form className="w-full max-w-[400px]" onSubmit={submit} noValidate>
      <AuthCard
        title={email ? "Activate your account" : "Reset your password"}
        description={email ?? "Choose a new password for your account."}
        footer={
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Saving..." : "Save password"}
          </Button>
        }
      >
        <AuthField>
          <label htmlFor="password">New password</label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            aria-invalid={!!fieldErrors.password}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
          />
          {fieldErrors.password ? (
            <p id="password-error" role="alert" className="text-sm text-destructive">
              {fieldErrors.password}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Use 12 to 128 characters.</p>
          )}
        </AuthField>
        <AuthField>
          <label htmlFor="confirmPassword">Confirm password</label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            aria-invalid={!!fieldErrors.confirmPassword}
            aria-describedby={fieldErrors.confirmPassword ? "confirm-password-error" : undefined}
          />
          {fieldErrors.confirmPassword && (
            <p id="confirm-password-error" role="alert" className="text-sm text-destructive">
              {fieldErrors.confirmPassword}
            </p>
          )}
        </AuthField>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </AuthCard>
    </form>
  );
}
