import { privacyNotice as homehub } from "./homehub/privacy-notice.ts";
import { selectSite } from "./select.ts";
import type { Site } from "./site.ts";

export const privacyNotice = selectSite<Site["privacyNotice"]>({ homehub });
