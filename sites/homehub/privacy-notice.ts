import { buildPrivacyNotice, type PrivacyDeploymentConfig } from "@/lib/privacy-notice";

import { communityAgreement } from "./community-agreement.ts";
import { siteConfig } from "./config.ts";

/**
 * Home Hub's privacy notice configuration. Another deployment supplies its own copy of this file
 * in its own directory under `sites/`.
 *
 * Software-level disclosures live in `lib/privacy-notice.ts` so they stay in sync with the
 * codebase. The optional fields below describe the deployment, and `sectionOverrides` and
 * `extraSections` customize wording without modifying software code.
 *
 * Unconfirmed fields for Union Community Housing's Home Hub deployment are left unset so the
 * page renders cleanly until confirmed before launch.
 */
export const privacyNoticeDeployment: PrivacyDeploymentConfig = {
  // Confirm whether a distinct incorporated legal name applies instead of `siteConfig.operator.name`.
  operatorLegalName: undefined,

  // People accept this version when they activate their account. Change it whenever the notice
  // changes.
  lastUpdated: "2026-12-04",

  // Falls back to `siteConfig.contactEmail` when omitted. Confirm if a dedicated privacy officer,
  // privacy email address, phone number, or mailing address should be listed.
  contact: {
    name: undefined,
    role: undefined,
    email: undefined,
    phone: undefined,
    mailingAddress: undefined,
  },

  // The production app and database run in a Railway region in the United States. Confirm the
  // cross-border processing regions for Resend or other processors.
  infrastructure: {
    hostingProvider: "Railway",
    hostingRegion: "the United States",
    crossBorderRegions: undefined,
    crossBorderNote:
      "Information held in the United States is subject to United States law, and courts, law enforcement, and national security authorities there may be able to access it.",
  },

  // Confirm operator retention timelines for deactivated accounts, archived listings, and email
  // delivery records, plus the deletion/access request workflow and target response time.
  retentionAndRequests: {
    accountAndListingRetention: undefined,
    requestProcess: undefined,
    responseTimeframe: undefined,
  },

  // Confirm applicable privacy legislation or voluntary privacy framework (for example, Ontario /
  // Canadian privacy commitments) and whether to link a supervisory authority.
  jurisdiction: {
    description: undefined,
    authorityName: undefined,
    authorityUrl: undefined,
  },

  // The server looks up Walk Score only when this key is set, so the notice follows the same switch.
  walkScoreEnabled: Boolean(process.env.WALKSCORE_API_KEY),

  // Optional per-section overrides (`mode: "append"` or `mode: "replace"`).
  sectionOverrides: {},

  // Optional deployment-specific sections rendered before the final contact section.
  extraSections: [],
};

// The notice names who built the software. A different name changes the notice's text, so
// change `lastUpdated` with it.
export const privacyNotice = buildPrivacyNotice(
  {
    ...siteConfig,
    agreementTitle: communityAgreement.title,
    builder: { name: "CivicTech", url: "https://civictechwr.org/" },
  },
  privacyNoticeDeployment,
);
