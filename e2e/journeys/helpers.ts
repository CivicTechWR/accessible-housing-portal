import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import type { Locator, Page } from "@playwright/test";
import { z } from "zod";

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
