import { communityAgreement as homehub } from "./homehub/community-agreement.ts";
import { selectSite } from "./select.ts";
import type { Site } from "./site.ts";

export const communityAgreement = selectSite<Site["communityAgreement"]>({ homehub });
