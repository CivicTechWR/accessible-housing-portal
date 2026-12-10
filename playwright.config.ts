import { defineConfig, devices } from "@playwright/test";

import { E2E_BASE_URL, E2E_DATABASE_URL, E2E_EMAIL_CAPTURE_DIR, E2E_PORT } from "./e2e/settings.ts";
import { siteName } from "./sites/select.ts";

const JOURNEYS = "**/e2e/journeys/*.spec.ts";

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./e2e/test-results",
  fullyParallel: true,
  // `next dev` compiles each route on its first request, which can be slow on a cold CI runner.
  timeout: 120_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { outputFolder: "e2e/report", open: "never" }]],
  use: {
    baseURL: E2E_BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "desktop",
      testIgnore: JOURNEYS,
      grepInvert: /@mobile-only/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      testIgnore: JOURNEYS,
      grepInvert: /@desktop-only/,
      dependencies: ["setup"],
      // 375px is the narrowest phone still in common use. A page that fits there fits wider phones.
      use: { ...devices["Pixel 7"], viewport: { ...devices["Pixel 7"].viewport, width: 375 } },
    },
    {
      // Journeys publish listings and add accounts and custom fields, which the other specs would
      // see, so they run last.
      name: "journeys",
      testMatch: JOURNEYS,
      dependencies: ["desktop", "mobile"],
      // Journeys are the first to call most write endpoints, which `next dev` compiles on first use.
      expect: { timeout: 30_000 },
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    // Prepares the isolated review database, then serves the app from .next-review
    // so it can run beside a normal `npm run dev` on port 3000. This is `next dev` because
    // lib/auth.ts requires an HTTPS BETTER_AUTH_URL in production. Playwright never reuses a
    // running server by default, so the database is reset before every run.
    command: `node --conditions=react-server --import tsx e2e/prepare-database.ts && npm run dev -- --port ${E2E_PORT}`,
    url: E2E_BASE_URL,
    timeout: 180_000,
    stdout: "pipe",
    env: {
      // The specs read the site's values in this process, so the server has to run the same site
      // whatever `.env.local` says.
      SITE: siteName,
      HOMEHUB_REVIEW: "true",
      DATABASE_URL: E2E_DATABASE_URL,
      BETTER_AUTH_URL: E2E_BASE_URL,
      // Test-only values. The email worker runs, but captured mail is written to disk, never sent.
      BETTER_AUTH_SECRET: "playwright-only-auth-secret-not-for-production-use",
      EMAIL_JOB_SECRET: "playwright-only-email-job-secret-not-for-production",
      EMAIL_TRANSPORT: "capture",
      EMAIL_CAPTURE_DIR: E2E_EMAIL_CAPTURE_DIR,
      EMAIL_WORKER_ENABLED: "true",
      WALKSCORE_API_KEY: "",
    },
  },
});
