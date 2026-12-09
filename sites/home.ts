import { homeContent as homehub } from "./homehub/home.ts";
import { selectSite } from "./select.ts";
import type { Site } from "./site.ts";

export const homeContent = selectSite<Site["home"]>({ homehub });
