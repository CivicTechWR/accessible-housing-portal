import { randomUUID } from "node:crypto";

import { expect, test } from "../fixtures.ts";
import { fillListingForm, publishListing, waitForHydration } from "./helpers.ts";

test("a partner edits, duplicates, archives and restores a listing", async ({ openPageAs }) => {
  const id = randomUUID().slice(0, 8);
  const listing = { title: `Corner apartment ${id}`, street: `${id} Managed Street` };
  const newTitle = `Renovated corner apartment ${id}`;
  const copyTitle = `Copy of ${newTitle}`;

  const page = await openPageAs("partner");
  const searcher = await openPageAs("searcher");
  let listingPath = "";
  // The cards on My Listings have no list, heading or landmark role to find them by.
  const card = (title: string) =>
    page.locator('[data-slot="card"]').filter({ has: page.getByText(title, { exact: true }) });
  // Loads the page from the server, because the card shows a new status before it is saved.
  const expectSavedStatus = async (title: string, status: "Draft" | "Published" | "Archived") => {
    await page.goto("/my-listings");
    await expect(card(title).getByText(status, { exact: true })).toBeVisible();
  };
  const expectSearcherFinds = async (title: string, count: 0 | 1) => {
    await searcher.goto("/listings");
    // Wait for the full list first, so a count of 0 can only come from the search.
    await expect(searcher.getByText(/^[1-9]\d* listings? found$/)).toBeVisible();
    const search = searcher.getByRole("searchbox", { name: "Search city, address, or building" });
    await waitForHydration(search);
    await search.fill(title);
    await expect(
      searcher.getByText(count === 1 ? "1 listing found" : "0 listings found"),
    ).toBeVisible();
  };

  await test.step("Publish a listing to work with", async () => {
    await page.goto("/listing-form");
    await fillListingForm(page, listing);
    await publishListing(page, listing);
  });

  await test.step("Change the title and rent", async () => {
    await page.getByRole("link", { name: "Edit listing" }).click();
    const title = page.getByLabel("Title *", { exact: true });
    await expect(title).toHaveValue(listing.title);
    await title.fill(newTitle);
    await page.getByLabel("Monthly Rent ($) *").fill("1525");
    await page.getByRole("button", { name: "Save Changes" }).click();

    await expect(page).toHaveURL(/\/listings\/[0-9a-f-]+$/);
    listingPath = new URL(page.url()).pathname;
    await page.reload();
    await expect(page.getByRole("heading", { name: newTitle, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "$1,525/month" })).toBeVisible();
  });

  await test.step("Duplicate it as a draft", async () => {
    await page.goto("/my-listings");
    const duplicate = card(newTitle).getByRole("button", { name: "Duplicate" });
    await waitForHydration(duplicate);
    await duplicate.click();
    await page
      .getByRole("dialog", { name: "Duplicate listing" })
      .getByRole("button", { name: "Duplicate as draft" })
      .click();

    await expect(page.getByRole("heading", { name: "Draft Listing" })).toBeVisible();
    await expect(page.getByLabel("Title *", { exact: true })).toHaveValue(copyTitle);
    await expect(page.getByLabel("Street address 1 *")).toHaveValue(listing.street);

    await expectSavedStatus(copyTitle, "Draft");
    await expect(card(newTitle).getByText("Published", { exact: true })).toBeVisible();
  });

  await test.step("A searcher finds the published listing", async () => {
    await expectSearcherFinds(newTitle, 1);
  });

  await test.step("Archive the original", async () => {
    const archive = card(newTitle).getByRole("button", { name: "Archive" });
    await waitForHydration(archive);
    await archive.click();
    await page
      .getByRole("alertdialog", { name: "Archive this listing?" })
      .getByRole("button", { name: "Archive" })
      .click();
    // The card changes before the request finishes. Restore appears once it has.
    await expect(card(newTitle).getByRole("button", { name: "Restore" })).toBeVisible();

    await expectSavedStatus(newTitle, "Archived");
    await expect(card(copyTitle).getByText("Draft", { exact: true })).toBeVisible();
  });

  await test.step("The searcher can no longer find or open it", async () => {
    await expectSearcherFinds(newTitle, 0);
    await searcher.goto(listingPath);
    await expect(searcher.getByRole("heading", { name: "Listing not found" })).toBeVisible();
  });

  await test.step("Restore it, which makes it a draft", async () => {
    const restore = card(newTitle).getByRole("button", { name: "Restore" });
    await waitForHydration(restore);
    await restore.click();
    await expect(card(newTitle).getByRole("button", { name: "Archive" })).toBeVisible();

    await expectSavedStatus(newTitle, "Draft");
  });
});
