import { siteConfig as homehub } from "./homehub/config.ts";
import { selectSite } from "./select.ts";
import type { Site } from "./site.ts";

export const siteConfig = selectSite<Site["config"]>({ homehub });
