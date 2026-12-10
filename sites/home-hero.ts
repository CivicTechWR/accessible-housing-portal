import homehub from "./homehub/home-hero.webp";
import { selectSite } from "./select.ts";
import type { Site } from "./site.ts";

// Only the Next build can import an image file, so nothing that Jest or a Node script loads may
// import this module.
export const homeHero = selectSite<Site["homeHero"]>({ homehub });
