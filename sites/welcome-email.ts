import { welcomeEmailContent as homehub } from "./homehub/welcome-email.ts";
import { selectSite } from "./select.ts";
import type { Site } from "./site.ts";

export const welcomeEmailContent = selectSite<Site["welcomeEmail"]>({ homehub });
