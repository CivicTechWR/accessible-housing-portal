import { WALK_SCORE_ATTRIBUTION_URL } from "../../lib/walk-score/attribution.ts";
import type { Site } from "../site.ts";
import { siteConfig } from "./config.ts";

export const homeContent: Site["home"] = {
  metadata: {
    title: `${siteConfig.name} | Affordable & Accessible Housing Rental Listings in Waterloo Region`,
    description: `${siteConfig.name} is a platform connecting affordable and accessible housing navigators with values-aligned providers in Waterloo Region.`,
  },
  hero: {
    heading: "Affordable, accessible rentals in Waterloo Region",
    lead: "Connecting affordable, accessible housing navigators with values-aligned providers.",
  },
  about: {
    // The section renders the site name in bold before this paragraph.
    paragraph: [
      "is a community-led rental listing platform connecting housing navigators from social service organizations with affordable and accessible units from values-aligned housing providers. Co-created by ",
      { text: siteConfig.operator.name, href: siteConfig.operator.url },
      " and ",
      { text: "CivicTech", href: "https://civictechwr.org/" },
      ", the platform offers transparent listings—including pricing, accessibility features, and forms of income landlords will accept.",
    ],
    aimsIntro: "The platform aims to:",
    aims: [
      "Streamline the search for affordable and accessible housing units.",
      "Rent accessible and affordable units to tenants who most benefit from their features.",
    ],
  },
  audiences: [
    {
      heading: "For housing navigators and case workers",
      body: [
        `Finding a unit that works for a client often means informal calls, several listing sites, and checking accessibility details through site visits. ${siteConfig.name} puts listings from values-aligned providers in one place, on a map, with filters for accessibility and affordability features. Listings also show `,
        { text: "Walk Score®", href: WALK_SCORE_ATTRIBUTION_URL },
        " and transit ratings where available. Saved filters and alerts are coming soon!",
      ],
    },
    {
      heading: "For housing providers and developers",
      body: [
        `Accessible and affordable units do the most good when they go to tenants who need their features. ${siteConfig.name} puts your listings in front of housing navigators and case workers from trusted social agencies, ensuring you fill units efficiently and with supported tenants.`,
      ],
    },
  ],
  scope: {
    is: [
      "A listing website for affordable and accessible units in Waterloo Region—think Realtor.ca for specific types of units.",
      "Free to join",
      "For use by housing navigators, case workers, social support organizations",
      "For use by understanding and flexible housing providers—who are often willing to collaborate with support organizations and tenants in a variety of ways to ensure a stable housing situation.",
    ],
    isNot: [
      "Intended as an alternative to CHAC or the PATHS List.",
      "Providing direct support, referrals, or guidance to find appropriate housing.",
      "A mediator between organizations, individuals and housing providers.",
      "Open to the public.",
    ],
  },
  access: {
    heading: "Getting access",
    body: `${siteConfig.name} is invitation-only while we onboard our first cohort of navigators and providers. Please reach out if you would like to learn more about ${siteConfig.name}.`,
  },
};
