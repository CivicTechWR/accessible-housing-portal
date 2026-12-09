import { afterEach, describe, expect, it, jest } from "@jest/globals";

const originalSite = process.env.SITE;

// The module reads SITE once when it loads, so each call loads a fresh copy.
function loadSiteName(site: string) {
  process.env.SITE = site;
  jest.resetModules();
  return jest.requireActual<typeof import("./select.ts")>("./select.ts").siteName;
}

describe("site selection", () => {
  afterEach(() => {
    if (originalSite === undefined) delete process.env.SITE;
    else process.env.SITE = originalSite;
  });

  it("rejects a name that is not a site instead of falling back to another one", () => {
    expect(() => loadSiteName("not-a-site")).toThrow('SITE is "not-a-site"');
  });

  // The Dockerfile sets SITE to an empty string when the build passes no argument.
  it("treats an empty SITE as unset", () => {
    expect(loadSiteName("")).toBe("homehub");
  });
});
