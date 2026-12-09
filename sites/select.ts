// Resolves which directory under `sites/` this build or process uses. Node scripts load this file
// without the `@/` alias, so it and the files it imports use relative paths that end in `.ts`.

/**
 * One entry per directory under `sites/`. A new name stops every `sites/*.ts` selector from
 * compiling until it lists the new site.
 */
export const siteNames = ["homehub"] as const;

export type SiteName = (typeof siteNames)[number];

const defaultSiteName: SiteName = "homehub";

// `next.config.ts` replaces `process.env.SITE` with the build's site name in server and client
// bundles, and that only happens when the expression is written out in full. Jest and Node
// scripts read the variable from their own environment.
const requestedName = process.env.SITE || defaultSiteName;
const knownName = siteNames.find((name) => name === requestedName);

if (!knownName) {
  throw new Error(
    `SITE is "${requestedName}", which is not a directory under sites/. Use one of: ${siteNames.join(", ")}.`,
  );
}

export const siteName: SiteName = knownName;

/** Returns the selected site's value. The record type makes each caller list every site. */
export function selectSite<Value>(valueBySite: Record<SiteName, Value>): Value {
  return valueBySite[siteName];
}
