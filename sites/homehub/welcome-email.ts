import type { Site, WelcomeLetter } from "../site.ts";
import { siteConfig } from "./config.ts";

const operatorLink = { text: siteConfig.operator.name, href: siteConfig.operator.url };
const civicTechLink = { text: "CivicTech", href: "https://civictechwr.org/" };

// Both letters have the same sections, so each role supplies only the wording that differs.
function letter(copy: {
  subject: string;
  introduction: string;
  /** The names of the two organisations sit between `aboutLead` and `aboutRest`. */
  aboutLead: string;
  aboutRest: string;
  expectations: { title: string; body: string }[];
  /** Completes the sentence "Once created, you will be able to …". */
  accountAccess: string;
  pilotHeading: string;
  pilot: string;
  signOff: string;
}): WelcomeLetter {
  return {
    subject: copy.subject,
    body: [
      { type: "paragraph", text: [copy.introduction] },
      { type: "heading", text: `What is ${siteConfig.name}?` },
      {
        type: "paragraph",
        text: [`${copy.aboutLead} `, operatorLink, " and ", civicTechLink, copy.aboutRest],
      },
      { type: "heading", text: "What You Can Expect" },
      { type: "list", items: copy.expectations },
      { type: "heading", text: "What Comes Next" },
      {
        type: "paragraph",
        text: [
          {
            strong: `You will receive a system-generated email inviting you to create an account in ${siteConfig.name}.`,
          },
          ` Once created, you will be able to ${copy.accountAccess}. As an additional support, you may book a 30 min call with us to answer any questions you may have.`,
        ],
        action: {
          label: "Book a call",
          linkText: "Click here to book a call if you would like.",
          href: siteConfig.bookingUrl,
        },
      },
      { type: "heading", text: copy.pilotHeading },
      { type: "paragraph", text: [copy.pilot] },
      {
        type: "action",
        action: {
          label: "Fill out our feedback form",
          linkText: "Click here to fill out our feedback form.",
          href: siteConfig.feedbackFormUrl,
        },
      },
    ],
    signOff: [copy.signOff, `The ${siteConfig.name} Team`],
  };
}

export const welcomeEmailContent: Site["welcomeEmail"] = {
  user: letter({
    subject: `Welcome to ${siteConfig.name} — Simplifying housing navigation for your clients`,
    introduction: `Welcome to ${siteConfig.name}! We're thrilled to have you join us as an early user.`,
    aboutLead: `${siteConfig.name} was co-created through a partnership between`,
    aboutRest: ` to address a critical challenge in our community—making it easier to find and access affordable and accessible housing. Instead of navigating dozens of separate waitlists, ${siteConfig.name} provides a centralized digital space connecting community members and housing navigators directly with non-market housing listings.`,
    expectations: [
      {
        title: "Tailored Relevant Listings",
        body: "Access non-profit, co-operative, and municipal housing options in one place.",
      },
      {
        title: "Clear Accessibility & Pricing Details",
        body: "Easily view physical accessibility features, unit costs, and eligibility criteria up front.",
      },
      {
        title: "Direct Connections",
        body: "Streamline outreach to housing providers on behalf of the community members you support.",
      },
    ],
    accountAccess: "explore listings and connect with housing providers",
    pilotHeading: "Help Us Build This Together",
    pilot: `Please keep in mind that ${siteConfig.name} is currently in its pilot phase. As a prototype, we are actively refining features based on real-world use. Your frontline experience as a case worker or social worker is invaluable to us—if you spot bugs, have ideas, or want to share feedback, please let us know!`,
    signOff: "Warmly,",
  }),
  partner: letter({
    subject: `Welcome to ${siteConfig.name} — Connecting your properties with the community`,
    introduction: `Thank you for joining ${siteConfig.name}! We are excited to partner with your organization to streamline affordable and accessible housing matching across our region.`,
    aboutLead: `${siteConfig.name} is a regional platform built through a collaboration between`,
    aboutRest:
      ". It was designed specifically for community housing providers, non-profits, co-operatives, and municipal partners to showcase available units and connect directly with housing navigators, case workers and social support organizations.",
    expectations: [
      {
        title: "Centralized Visibility",
        body: "Reach established and trusted housing navigators and case workers without relying on fragmented listing channels or word-of-mouth.",
      },
      {
        title: "Transparent Attributes",
        body: "Highlight your property's specific affordability terms, unit features, and accessibility accommodations.",
      },
      {
        title: "Direct Communication",
        body: "Allow interested parties to reach out to your team directly based on your shared contact preferences.",
      },
    ],
    accountAccess: "explore the platform and create listings",
    pilotHeading: "A Note on Our Pilot Phase",
    pilot: `Because ${siteConfig.name} is a live pilot, we are continuously testing and making improvements. We view our housing providers as true co-builders of this tool. As you create listings and interact with the platform, we warmly welcome your feedback on how we can make the tool more efficient for your team.`,
    signOff: "In community,",
  }),
};
