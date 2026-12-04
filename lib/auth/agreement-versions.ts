import "server-only";

import { z } from "zod";

import { communityAgreement } from "@/content/community-agreement";
import { privacyNotice } from "@/content/privacy-notice";
import { agreementDocumentEnum, type AgreementDocument } from "@/db/schema";
import type { DocumentVersion } from "@/shared/document-version";

export type AgreementVersions = Record<AgreementDocument, DocumentVersion>;

/** The version of each document that a person must accept to activate their account. */
export const currentAgreementVersions = {
  community_agreement: communityAgreement.lastUpdated,
  privacy_notice: privacyNotice.lastUpdated,
} satisfies AgreementVersions;

/** Accepts only the current version of every document. */
export const acceptedAgreementVersionsSchema = z
  .record(z.enum(agreementDocumentEnum.enumValues), z.string())
  .refine((accepted) =>
    agreementDocumentEnum.enumValues.every(
      (document) => accepted[document] === currentAgreementVersions[document],
    ),
  );
