import type { StaticImageData } from "next/image";

import type { UserRole } from "@/db/schema";
import type { PrivacyNoticeDocument } from "@/lib/privacy-notice";
import type { DocumentVersion } from "@/shared/document-version";

type Organization = { name: string; url: string };

type TextLink = { text: string; href: string };

/** Copy that can contain links. A string is plain text and an object is a link. */
export type TextWithLinks = (string | TextLink)[];

type HomeAudience = { heading: string; body: TextWithLinks };

/**
 * Paragraph copy for an email. `strong` text is bold in HTML. Plain text shows it unmarked and
 * shows a link's text without its address.
 */
export type EmailText = (TextWithLinks[number] | { strong: string })[];

/**
 * A link the reader is asked to follow. HTML shows `linkText` as the link. Plain text shows
 * `label`, a colon and the address.
 */
export type EmailAction = { label: string; linkText: string; href: string };

/**
 * One part of a letter's body. A paragraph's `action` follows it on the same line in HTML and on
 * its own line in plain text. An `action` block is its own paragraph, and HTML shows its link in
 * bold.
 */
export type WelcomeBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: EmailText; action?: EmailAction }
  | { type: "list"; items: { title: string; body: string }[] }
  | { type: "action"; action: EmailAction };

export type WelcomeLetter = {
  subject: string;
  /** Shown in order after the greeting. */
  body: WelcomeBlock[];
  /** One entry for each line of the closing, such as "Warmly," and a team name. */
  signOff: string[];
};

/**
 * What every directory under `sites/` supplies. Each key is one file in the site's directory, and
 * the matching file in `sites/` exports the selected site's value.
 */
export type Site = {
  /** `config.ts`. Short values shared by pages, emails, auth labels and scripts. */
  config: {
    name: string;
    tagline: string;
    /** What search engines show under the title of a page that sets no description of its own. */
    description: string;
    operator: Organization;
    contactEmail: string;
    feedbackFormUrl: string;
    bookingUrl: string;
    mapCenter: { longitude: number; latitude: number };
    repositoryUrl: string;
  };

  /** `community-agreement.ts`. The terms a person accepts when they activate their account. */
  communityAgreement: {
    title: string;
    /** A short line shown with the title on the agreement page and the activation step. */
    subtitle: string;
    lastUpdated: DocumentVersion;
    introduction: string;
    sections: {
      title: string;
      /** A `link` is rendered after the item's body. */
      items: { title: string; body: string; link?: TextLink }[];
    }[];
    closing: string;
  };

  /** `home.ts`. Landing page copy. */
  home: {
    /** `title` is the whole browser title. The page adds no site name to it. */
    metadata: { title: string; description: string };
    hero: { heading: string; lead: string };
    about: {
      /** The page renders the site name in bold before this paragraph. */
      paragraph: TextWithLinks;
      aimsIntro: string;
      aims: string[];
    };
    /** One block for each group the site serves. Links in a block open in a new tab. */
    audiences: HomeAudience[];
    scope: { is: string[]; isNot: string[] };
    access: { heading: string; body: string };
  };

  /** `home-hero.webp`. The photo behind the landing page heading. */
  homeHero: StaticImageData;

  /** `privacy-notice.ts`. Built with `buildPrivacyNotice` from the site's deployment details. */
  privacyNotice: PrivacyNoticeDocument;

  /**
   * `welcome-email.ts`. The letter an invited person gets before their invitation, by role. The
   * software adds the greeting and, before the sign-off, links to the community agreement and
   * the sign-in page. Admins get no letter. `null` means the site sends no welcome email.
   */
  welcomeEmail: Record<Exclude<UserRole, "admin">, WelcomeLetter> | null;
};
