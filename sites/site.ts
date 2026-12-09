import type { StaticImageData } from "next/image";

import type { PrivacyNoticeDocument } from "@/lib/privacy-notice";
import type { DocumentVersion } from "@/shared/document-version";

type Organization = { name: string; url: string };

type TextLink = { text: string; href: string };

/** Copy that can contain links. A string is plain text and an object is a link. */
export type TextWithLinks = (string | TextLink)[];

type HomeAudience = { heading: string; body: TextWithLinks };

type WelcomeLetter = {
  subject: string;
  introduction: string;
  /** The operator and builder names sit between `aboutLead` and `aboutRest`. */
  aboutLead: string;
  aboutRest: string;
  expectations: { title: string; body: string }[];
  /** Completes the sentence "Once created, you will be able to …". */
  accountAccess: string;
  pilotHeading: string;
  pilot: string;
  signOff: string;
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
    builder: Organization;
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

  /** `welcome-email.ts`. One letter for people who search for housing and one for providers. */
  welcomeEmail: { navigator: WelcomeLetter; provider: WelcomeLetter };
};
