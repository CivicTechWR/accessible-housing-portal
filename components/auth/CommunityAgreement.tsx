"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import { AuthCard } from "@/components/auth/AuthCard";
import { CommunityAgreementTerms } from "@/components/community-agreement/CommunityAgreementTerms";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { siteConfig } from "@/lib/site-config";

type CommunityAgreementProps = {
  onAccept: () => void;
};

const ERROR_ID = "community-agreement-error";

export function CommunityAgreement({ onAccept }: CommunityAgreementProps) {
  const [agreed, setAgreed] = useState(false);
  const [readPrivacyNotice, setReadPrivacyNotice] = useState(false);
  const [showError, setShowError] = useState(false);
  const agreementRef = useRef<HTMLButtonElement>(null);
  const privacyNoticeRef = useRef<HTMLButtonElement>(null);

  // The button stays enabled, so it is always readable and focusable. Pressing it with a box
  // unticked explains what is missing and moves focus to the first unticked box.
  function handleContinue() {
    if (agreed && readPrivacyNotice) {
      onAccept();
      return;
    }
    setShowError(true);
    (agreed ? privacyNoticeRef : agreementRef).current?.focus();
  }

  const isMissing = (checked: boolean) => showError && !checked;

  return (
    <AuthCard
      title="Community agreement and terms of use"
      description={`Read the agreement below, then confirm to continue setting up your ${siteConfig.name} account.`}
      className="max-w-3xl"
    >
      <CommunityAgreementTerms showClosing={false} openInternalLinksInNewTab />

      {/* Stays at the bottom of the screen while the terms scroll past, so the next step is
          always in view. The shadow separates it from the text scrolling underneath. */}
      <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t bg-card px-4 py-3 shadow-[0_-8px_20px_-8px_rgb(0_0_0/0.12)] sm:-mx-8 sm:-mb-8 sm:flex-row sm:items-center sm:justify-between sm:rounded-b-xl sm:px-8 sm:py-4 dark:shadow-[0_-10px_24px_-8px_rgb(0_0_0/0.6)]">
        <div className="space-y-2">
          <div className="flex items-start gap-3">
            <Checkbox
              ref={agreementRef}
              id="community-agreement"
              checked={agreed}
              aria-invalid={isMissing(agreed) ? true : undefined}
              aria-describedby={isMissing(agreed) ? ERROR_ID : undefined}
              onCheckedChange={(checked) => setAgreed(checked === true)}
              className="mt-0.5"
            />
            <label htmlFor="community-agreement" className="text-base leading-snug font-medium">
              I have read and agree to the community agreement and terms of use.
            </label>
          </div>
          <div className="flex items-start gap-3">
            <Checkbox
              ref={privacyNoticeRef}
              id="privacy-notice"
              checked={readPrivacyNotice}
              aria-invalid={isMissing(readPrivacyNotice) ? true : undefined}
              aria-describedby={isMissing(readPrivacyNotice) ? ERROR_ID : undefined}
              onCheckedChange={(checked) => setReadPrivacyNotice(checked === true)}
              className="mt-0.5"
            />
            {/* Browsers do not toggle a label's control when a link inside the label is clicked. */}
            <label htmlFor="privacy-notice" className="text-base leading-snug font-medium">
              I have read the{" "}
              <Link
                href="/privacy-notice"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-text underline underline-offset-4"
              >
                privacy notice
              </Link>
              .
            </label>
          </div>
          {showError && !(agreed && readPrivacyNotice) ? (
            <p id={ERROR_ID} role="alert" className="text-sm text-destructive">
              Tick both boxes before continuing.
            </p>
          ) : null}
        </div>
        <Button type="button" size="lg" className="shrink-0 max-sm:w-full" onClick={handleContinue}>
          Agree and continue
        </Button>
      </div>
    </AuthCard>
  );
}
