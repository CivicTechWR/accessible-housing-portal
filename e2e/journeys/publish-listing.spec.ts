import { randomUUID } from "node:crypto";

import { expect, test } from "../fixtures.ts";
import { fillListingForm, publishListing, waitForHydration } from "./helpers.ts";

test("a partner publishes a listing with a photo and a searcher finds it", async ({
  openPageAs,
}) => {
  const id = randomUUID().slice(0, 8);
  const listing = { title: `Garden apartment ${id}`, street: `${id} Published Street` };
  const caption = `Front of the building ${id}`;
  const description = "Ground floor unit beside the community garden.";

  const partner = await openPageAs("partner");
  const searcher = await openPageAs("searcher");

  await test.step("The partner starts a listing and fills in the details", async () => {
    await partner.goto("/my-listings");
    await partner.getByRole("link", { name: "New listing" }).click();
    await fillListingForm(partner, listing);
    await partner.getByLabel("Description", { exact: true }).fill(description);
  });

  await test.step("The partner adds a photo with a caption", async () => {
    await partner
      .getByLabel("Images", { exact: true })
      .setInputFiles("e2e/journeys/listing-photo.png");
    await partner.getByRole("textbox", { name: "Write an image caption" }).fill(caption);
    await expect(partner.getByRole("img", { name: caption }).first()).toBeVisible();
  });

  await test.step("The partner publishes the listing", async () => {
    await publishListing(partner, listing);
  });

  await test.step("The searcher finds the listing on the listings page", async () => {
    await searcher.goto("/listings");
    const search = searcher.getByRole("searchbox", {
      name: "Search city, address, or building",
    });
    await waitForHydration(search);
    await search.fill(listing.title);
    await search.press("Enter");
    await expect(searcher.getByText("1 listing found")).toBeVisible();
    // A photo that fails to load still takes up space, so check that the browser decoded it.
    await expect(
      searcher.getByRole("img", { name: `${listing.street}, Kitchener` }),
    ).not.toHaveJSProperty("naturalWidth", 0);
  });

  await test.step("The searcher opens the listing and sees its details and photo", async () => {
    await searcher
      .getByRole("link", { name: `View listing: ${listing.street}, Kitchener` })
      .click();
    await expect(searcher.getByRole("heading", { name: listing.title, exact: true })).toBeVisible();
    await expect(searcher.getByRole("heading", { name: "$1,450/month" })).toBeVisible();
    await expect(searcher.getByText(description)).toBeVisible();

    // The width of listing-photo.png, so this is the uploaded photo and not a placeholder.
    await expect(searcher.getByRole("img", { name: caption })).toHaveJSProperty(
      "naturalWidth",
      320,
    );
  });
});
