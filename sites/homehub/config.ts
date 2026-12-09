import type { Site } from "../site.ts";

// Home Hub's short values, shared by pages, emails, auth labels and scripts. The first group
// describes this deployment. The second describes the open source project. Another deployment
// supplies its own copy of this file in its own directory under `sites/`.
// Import only types here, so server code, client components and Node scripts can all load this file.
export const siteConfig: Site["config"] = {
  name: "Home Hub",
  tagline: "Connect with affordable housing",
  description: "Connecting social workers with affordable housing providers in Waterloo Region.",
  operator: { name: "Union Community Housing", url: "https://unioncommunityhousing.org/" },
  contactEmail: "hello@unioncommunityhousing.org",
  feedbackFormUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLSdmgdBsahBMIuU6AQngwArIKwCn_yJHZ299YtyT2FtT_FahCQ/viewform",
  bookingUrl: "https://calendar.app.google/Yc5KABhWMtDBFg5p7",
  mapCenter: { longitude: -80.52, latitude: 43.46 },

  builder: { name: "CivicTech", url: "https://civictechwr.org/" },
  repositoryUrl: "https://github.com/CivicTechWR/accessible-housing-portal",
};
