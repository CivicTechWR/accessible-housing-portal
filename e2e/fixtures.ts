import { randomInt } from "node:crypto";

import { test as base, expect, type BrowserContext, type Page, type Route } from "@playwright/test";

import { createAccount } from "./accounts.ts";
import { E2E_BASE_URL, type Role } from "./settings.ts";

// Replaces every request that leaves the app with local stand-ins, so screenshots are the same
// on every run and need no network: listing photos, the footer logo, and the OpenFreeMap map.

const PLACEHOLDER_IMAGE = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
  <rect width="800" height="600" fill="#dfe4ea"/>
  <path d="M300 400l90-120 70 90 50-60 90 90z" fill="#b4bcc6"/>
  <circle cx="330" cy="230" r="34" fill="#b4bcc6"/>
</svg>`;

// A MapLibre style with only a background layer. Listing markers are HTML, so they still render.
const BLANK_MAP_STYLE = JSON.stringify({
  version: 8,
  name: "Playwright blank",
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#eef1f4" } }],
});

// The Civic Tech WR footer logo renders as nothing rather than a gray box.
// Every other outside image is a listing photo and gets the placeholder.
const TRANSPARENT_IMAGE = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>`;
const DECORATIVE_IMAGE_HOSTS = new Set(["civictechwr.org"]);

function isLocal(url: URL) {
  return url.hostname === "localhost" || url.hostname === "127.0.0.1";
}

function fulfillPlaceholderImage(route: Route) {
  return route.fulfill({ contentType: "image/svg+xml", body: PLACEHOLDER_IMAGE });
}

async function mockExternalRequests(context: BrowserContext) {
  await context.route(
    (url) => !isLocal(url),
    (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.hostname === "tiles.openfreemap.org" && url.pathname.startsWith("/styles/")) {
        return route.fulfill({ contentType: "application/json", body: BLANK_MAP_STYLE });
      }
      if (request.resourceType() !== "image") return route.abort("blockedbyclient");
      if (DECORATIVE_IMAGE_HOSTS.has(url.hostname)) {
        return route.fulfill({ contentType: "image/svg+xml", body: TRANSPARENT_IMAGE });
      }
      return fulfillPlaceholderImage(route);
    },
  );

  // next/image fetches remote photos on the server; answer the browser's /_next/image request instead.
  await context.route(
    (url) => url.pathname === "/_next/image" && /^https?:/.test(url.searchParams.get("url") ?? ""),
    fulfillPlaceholderImage,
  );
}

function randomPrivateIp() {
  return `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;
}

type Fixtures = {
  /**
   * Opens a page in a new browser context, as another person on their own device. Every role but
   * "anonymous" is signed in to a new account that no other test uses.
   */
  openPageAs: (role: Role) => Promise<Page>;
};

export const test = base.extend<Fixtures>({
  context: async ({ context }, use) => {
    await mockExternalRequests(context);
    await use(context);
  },

  openPageAs: async ({ browser }, use) => {
    const contexts: BrowserContext[] = [];

    await use(async (role) => {
      const context = await browser.newContext({
        // Auth requests are rate limited by the client IP that the hosting proxy puts in this
        // header. Give each person their own, so tests running together don't share one limit.
        extraHTTPHeaders: { "X-Real-IP": randomPrivateIp() },
      });
      contexts.push(context);
      await mockExternalRequests(context);

      if (role !== "anonymous") {
        const { email, password } = await createAccount(role);
        const response = await context.request.post("/api/auth/sign-in/email", {
          // better-auth rejects cookie-setting requests without a trusted Origin.
          headers: { Origin: E2E_BASE_URL },
          data: { email, password },
        });
        expect(response.ok(), await response.text()).toBe(true);
      }
      return context.newPage();
    });

    await Promise.all(contexts.map((context) => context.close()));
  },
});

export { expect };
