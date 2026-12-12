import { createHmac } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import type { Locator, Page } from "@playwright/test";
import { z } from "zod";

import {
  createDraftListingResponseSchema,
  type ReplaceListingInput,
} from "../../shared/schemas/listings.ts";
import type { TestAccount } from "../accounts.ts";
import { expect } from "../fixtures.ts";
import { E2E_EMAIL_CAPTURE_DIR } from "../settings.ts";

/**
 * Waits until React handles input on this control. After a full page load the server's HTML shows
 * first, and clicks and typing are lost until React attaches its props to the element.
 */
export async function waitForHydration(control: Locator) {
  // toPass also retries when a navigation replaces the element while it is being read.
  await expect(async () => {
    const hydrated = await control.evaluate((element) =>
      Object.keys(element).some((key) => key.startsWith("__reactProps$")),
    );
    expect(hydrated).toBe(true);
  }).toPass({ timeout: 30_000 });
}

/** Fills in and submits the sign-in form. The caller checks what happens next. */
export async function submitSignInForm(
  page: Page,
  { email, password }: Pick<TestAccount, "email" | "password">,
) {
  const emailField = page.getByLabel("Email", { exact: true });
  await waitForHydration(emailField);
  await emailField.fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

/** Signs in through the form and waits for Manage account, where it returns to. */
export async function signInToManageAccount(
  page: Page,
  account: Pick<TestAccount, "email" | "password">,
) {
  await page.goto("/sign-in?callbackUrl=/manage-account");
  await submitSignInForm(page, account);
  await expect(page).toHaveURL("/manage-account");
}

/**
 * For toHaveURL: the sign-in page, sent back to Manage account. The proxy encodes the callback
 * URL and the page's own redirect doesn't, so compare the parsed value.
 */
export function isSignInReturningToManageAccount(url: URL) {
  return url.pathname === "/sign-in" && url.searchParams.get("callbackUrl") === "/manage-account";
}

type ManageAccountHeading = "Passkeys" | "Authenticator app" | "Password" | "Signed-in devices";

/** A section of Manage account, which is a region named by its heading. */
export function manageAccountSection(page: Page, heading: ManageAccountHeading) {
  return page.getByRole("region", { name: heading });
}

/**
 * Turns on the authenticator from Manage account, which the page must be showing. Returns the
 * setup key for authenticatorCode() and the recovery codes shown once it's on.
 */
export async function turnOnAuthenticator(page: Page, password: string) {
  const section = manageAccountSection(page, "Authenticator app");
  const setUp = section.getByRole("button", { name: "Set up authenticator" });
  await waitForHydration(setUp);
  await setUp.click();
  // Set up asks for the password before showing the setup key.
  await section.getByLabel("Current password", { exact: true }).fill(password);
  await section.getByRole("button", { name: "Continue" }).click();

  await section.getByText("Enter setup key manually").click();
  const setupKey = (await section.getByRole("code").textContent()) ?? "";
  await section.getByLabel("Authenticator code").fill(authenticatorCode(setupKey));
  await section.getByRole("button", { name: "Verify and enable" }).click();
  await expect(
    page.getByText("Authenticator verification enabled. Save your recovery codes."),
  ).toBeVisible();
  // The codes are one per line in a <pre>, which has no role to find it by.
  const recoveryCodes = (await section.locator("pre").textContent())?.split("\n") ?? [];
  return { setupKey, recoveryCodes };
}

/** Fills in the form behind invite and reset links, then follows its link to sign in. */
export async function saveNewPassword(page: Page, password: string) {
  const passwordField = page.getByLabel("New password");
  await waitForHydration(passwordField);
  await passwordField.fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { name: "Password saved" })).toBeVisible();
  await page.getByRole("link", { name: "Go to sign in" }).click();
}

const capturedEmailSchema = z.object({ to: z.string(), subject: z.string(), html: z.string() });

/** Waits for the email worker to send a matching message, then shows it in the page. */
export async function openEmail(page: Page, message: { to: string; subject: RegExp }) {
  let html = "";
  // Also retries when the directory doesn't exist yet or a file is only partly written.
  await expect(async () => {
    // Skips anything else in the directory, such as the .DS_Store that Finder adds.
    const files = (await readdir(E2E_EMAIL_CAPTURE_DIR)).filter((file) => file.endsWith(".json"));
    const emails = await Promise.all(
      files.map(async (file) =>
        capturedEmailSchema.parse(
          JSON.parse(await readFile(join(E2E_EMAIL_CAPTURE_DIR, file), "utf8")),
        ),
      ),
    );
    const email = emails.find(
      ({ to, subject }) => to === message.to && message.subject.test(subject),
    );
    if (!email)
      throw new Error(`No email to ${message.to} with a subject like ${message.subject}.`);
    html = email.html;
  }).toPass({ timeout: 30_000 });
  await page.setContent(html);
}

/** Fills in every field that a listing needs before it can be published. */
export async function fillListingForm(page: Page, listing: { title: string; street: string }) {
  const title = page.getByLabel("Title *", { exact: true });
  await waitForHydration(title);
  await title.fill(listing.title);
  await page.getByRole("combobox", { name: "Building type *" }).click();
  await page.getByRole("option", { name: "Apartment" }).click();
  await page.getByLabel("Bedrooms *").fill("2");
  await page.getByLabel("Bathrooms *").fill("1");
  await page.getByLabel("Monthly rent ($) *").fill("1450");
  await page.getByLabel("Initial lease term in months *").fill("12");
  await page.getByLabel("Property name *").fill("Journey Court");
  await page.getByLabel("Street address 1 *").fill(listing.street);
  await page.getByLabel("City *").fill("Kitchener");
  await page.getByLabel("Province *").fill("ON");
  await page.getByLabel("Postal code *").fill("N2G 1A1");
  await page.getByLabel("Contact name *").fill("Jordan Lee");
  await page.getByLabel("Contact email *").fill("leasing@homehub.test");
  await page.getByLabel("Contact phone *").fill("519-555-0142");
}

/** Publishes the listing in the form and waits for its public page. */
export async function publishListing(page: Page, listing: { title: string }) {
  await page.getByRole("button", { name: "Publish listing" }).click();
  // Publishing saves a draft, updates it and loads the listing page. On a cold server `next dev`
  // compiles all three first, which took 19 seconds in CI.
  await expect(page).toHaveURL(/\/listings\/[0-9a-f-]+$/, { timeout: 60_000 });
  await expect(page.getByRole("heading", { name: listing.title, exact: true })).toBeVisible();
}

/**
 * Publishes a listing through the API the listing form calls, owned by the account the page is
 * signed in as. For journeys that need a listing to work with but aren't testing the form. It has
 * the same details fillListingForm enters. Returns the listing's page path.
 */
export async function createPublishedListing(
  page: Page,
  listing: { title: string; street: string },
) {
  const draft = await page.request.post("/api/listing-drafts");
  expect(draft.ok(), await draft.text()).toBe(true);
  const { id } = createDraftListingResponseSchema.parse(await draft.json()).data;

  const details: ReplaceListingInput = {
    title: listing.title,
    name: "Journey Court",
    description: null,
    address: {
      street: listing.street,
      street2: null,
      city: "Kitchener",
      province: "ON",
      postalCode: "N2G 1A1",
    },
    unit: {
      bedrooms: 2,
      bathrooms: 1,
      sqft: null,
      rent: 1450,
      // The form sends today's date when the field is left empty.
      availableDate: new Date().toISOString().slice(0, 10),
    },
    accessibilityFeatureIds: [],
    applicationUrl: null,
    images: [],
    contact: { name: "Jordan Lee", email: "leasing@homehub.test", phone: "519-555-0142" },
    status: "published",
    unitNumber: null,
    buildingType: "apartment",
    leaseTermMonths: 12,
    heatingType: null,
    utilitiesIncluded: [],
    depositInfo: null,
  };
  const published = await page.request.put(`/api/listings/${id}`, { data: details });
  expect(published.ok(), await published.text()).toBe(true);
  return `/listings/${id}`;
}

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/**
 * Returns the code an authenticator app shows right now for a setup key. This is RFC 6238 with
 * the settings the app uses: SHA-1, six digits and a 30-second step.
 */
export function authenticatorCode(setupKey: string) {
  const bits = [...setupKey]
    .map((character) => {
      const value = BASE32_ALPHABET.indexOf(character);
      if (value === -1) throw new Error(`The setup key has a non-base32 character: ${character}`);
      return value.toString(2).padStart(5, "0");
    })
    .join("");
  // Leftover bits at the end are padding, not part of the key.
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hmac = createHmac("sha1", key).update(counter).digest();
  const offset = hmac.readUInt8(hmac.length - 1) & 0x0f;
  return String((hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/**
 * Gives the page a built-in authenticator, like a laptop's fingerprint reader, that approves
 * every request. The app only accepts passkeys stored on the device that verify the user, so the
 * authenticator does both. Chromium only.
 */
export async function addVirtualAuthenticator(page: Page) {
  const session = await page.context().newCDPSession(page);
  await session.send("WebAuthn.enable");
  await session.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
}
