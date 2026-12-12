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
    lead: "Listings for housing navigators, with the accessibility details that matter.",
    alt: "A brick apartment building with a ramp and handrail leading to wide automatic doors",
    exampleLocation: "King St W, Kitchener",
  },
  features: [
    {
      title: "Accessibility, item by item",
      body: "Barrier-free entrances, lowered counters, elevators and more, listed by the provider and searchable as filters.",
    },
    {
      title: "Rent and terms up front",
      body: "Monthly rent, deposit, utilities, lease term and the forms of income a landlord accepts, before anyone picks up the phone.",
    },
    {
      title: "On a map, with transit",
      body: "See every unit on one map, with Walk Score® and transit ratings where they're available.",
    },
  ],
  audiences: [
    {
      heading: "Housing navigators and case workers",
      body: [
        "Find units from values-aligned providers in one place, on a map, with filters for accessibility and affordability. Listings show ",
        { text: "Walk Score®", href: WALK_SCORE_ATTRIBUTION_URL },
        " and transit ratings where available, and saved filters and alerts are coming soon.",
      ],
    },
    {
      heading: "Housing providers and developers",
      body: [
        "Put accessible and affordable units in front of navigators and case workers from trusted social agencies, so they go to tenants who need their features.",
      ],
    },
  ],
  scope: {
    is: `${siteConfig.name} is a free listing site for affordable and accessible units in Waterloo Region, a bit like Realtor.ca for specific types of units. It's for housing navigators, case workers and social support organizations, and for understanding, flexible housing providers who work with support organizations and tenants to keep housing stable.`,
    isNot: `It isn't an alternative to CHAC or the PATHS List, and it isn't open to the public. ${siteConfig.name} doesn't give direct support, referrals or guidance on finding housing, and it doesn't mediate between organizations, individuals and housing providers.`,
  },
  access: {
    heading: "Getting access",
    body: `${siteConfig.name} is invitation-only while we onboard our first cohort of navigators and providers. Please reach out if you would like to learn more about ${siteConfig.name}.`,
  },
};
