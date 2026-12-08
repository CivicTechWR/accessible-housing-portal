import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

import { expect, test } from "../fixtures.ts";
import { fillListingForm, publishListing, waitForHydration } from "./helpers.ts";

test("a partner leaves a listing half done and picks it up again from My Listings", async ({
  openPageAs,
}) => {
  const title = `Half done apartment ${randomUUID().slice(0, 8)}`;
  const partner = await openPageAs("partner");

  await test.step("The partner starts a listing and the form saves it", async () => {
    await partner.goto("/listing-form");
    const titleField = partner.getByLabel("Title *", { exact: true });
    await waitForHydration(titleField);
    await titleField.fill(title);
    await partner.getByLabel("Monthly Rent ($) *").fill("1375");
    await expect(partner.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible();
  });

  await test.step("My Listings shows it as a draft that opens where they left off", async () => {
    await partner.goto("/my-listings");
    // The cards on My Listings have no list, heading or landmark role to find them by (#652).
    const card = partner
      .locator('[data-slot="card"]')
      .filter({ has: partner.getByText(title, { exact: true }) });
    await expect(card.getByText("Draft", { exact: true })).toBeVisible();
    await card.getByRole("link", { name: "Resume draft" }).click();

    await expect(partner.getByRole("heading", { name: "Draft Listing" })).toBeVisible();
    await expect(partner.getByLabel("Title *", { exact: true })).toHaveValue(title);
    await expect(partner.getByLabel("Monthly Rent ($) *")).toHaveValue("1375");
  });
});

test("publishing with details missing points to each one, then succeeds once they're filled", async ({
  openPageAs,
}) => {
  const id = randomUUID().slice(0, 8);
  const listing = { title: `Nearly finished apartment ${id}`, street: `${id} Missing Street` };
  const partner = await openPageAs("partner");
  const city = partner.getByLabel("City *");
  const phone = partner.getByLabel("Contact Phone *");

  await test.step("Publishing without a city or phone number says what's missing", async () => {
    await partner.goto("/listing-form");
    await fillListingForm(partner, listing);
    await city.fill("");
    await phone.fill("");
    await partner.getByRole("button", { name: "Publish Listing" }).click();

    await expect(partner.getByText("City is required")).toBeVisible();
    await expect(partner.getByText("Contact phone is required")).toBeVisible();
    await expect(city).toBeFocused();
    await expect(partner).toHaveURL(/\/listing-form/);
  });

  await test.step("Filling them in lets the listing publish", async () => {
    await city.fill("Kitchener");
    await phone.fill("519-555-0142");
    await publishListing(partner, listing);
  });
});

test("a partner adds two photos, removes one, and publishes with the other", async ({
  openPageAs,
}) => {
  const id = randomUUID().slice(0, 8);
  const listing = { title: `Two photo apartment ${id}`, street: `${id} Photo Street` };
  const removedCaption = `Removed photo ${id}`;
  const keptCaption = `Kept photo ${id}`;
  const photo = await readFile("e2e/journeys/listing-photo.png");
  const partner = await openPageAs("partner");
  const captions = partner.getByRole("textbox", { name: "Write an image caption" });

  await test.step("The partner uploads two photos and captions them", async () => {
    await partner.goto("/listing-form");
    await fillListingForm(partner, listing);
    await partner.getByLabel("Images", { exact: true }).setInputFiles([
      { name: "front.png", mimeType: "image/png", buffer: photo },
      { name: "kitchen.png", mimeType: "image/png", buffer: photo },
    ]);
    await expect(captions).toHaveCount(2);
    await captions.nth(0).fill(removedCaption);
    await captions.nth(1).fill(keptCaption);
  });

  await test.step("The partner removes the first photo", async () => {
    const remove = partner.getByRole("button", { name: "Remove", exact: true });
    await expect(remove).toHaveCount(2);
    await remove.first().click();
    await expect(captions).toHaveCount(1);
    await expect(captions).toHaveValue(keptCaption);
  });

  await test.step("The published listing has only the photo that was kept", async () => {
    await publishListing(partner, listing);
    // The width of listing-photo.png, so this is the uploaded photo and not a placeholder.
    await expect(partner.getByRole("img", { name: keptCaption })).toHaveJSProperty(
      "naturalWidth",
      320,
    );
    await expect(partner.getByRole("img", { name: removedCaption })).toHaveCount(0);
  });
});
