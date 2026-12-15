import { randomUUID } from "node:crypto";

import { expect, test } from "../fixtures.ts";
import { fillListingForm, publishListing, waitForHydration } from "./helpers.ts";

const CATEGORY = "Building Amenities";

test("an admin adds a listing field that partners fill in and searchers filter by", async ({
  openPageAs,
}) => {
  const id = randomUUID().slice(0, 8);
  const fieldLabel = `Scooter charging ${id}`;
  const listing = { title: `Scooter friendly apartment ${id}`, street: `${id} Charging Street` };

  const admin = await openPageAs("admin");
  const partner = await openPageAs("partner");
  const searcher = await openPageAs("searcher");

  await test.step("The admin adds a filterable field", async () => {
    await admin.goto("/admin/custom-listing-fields");
    const addField = admin.getByRole("button", { name: "Add Field" });
    await waitForHydration(addField);
    await addField.click();

    const dialog = admin.getByRole("dialog", { name: "Add Custom Field" });
    await dialog.getByLabel("Label *").fill(fieldLabel);
    // The category input's label isn't connected to it, so it has no accessible name.
    await dialog.locator("#field-category").fill(CATEGORY);
    await dialog.getByLabel("Applicability *").selectOption("building");
    await dialog.getByRole("checkbox", { name: /^Filterable/ }).check();
    await dialog.getByRole("button", { name: "Add Field" }).click();
    await expect(admin.getByText("Custom field created.")).toBeVisible();

    await admin.reload();
    const search = admin.getByLabel("Search fields");
    await waitForHydration(search);
    await search.fill(fieldLabel);
    await expect(
      admin.getByRole("checkbox", { name: `Toggle filterable for ${fieldLabel}` }),
    ).toBeChecked();
  });

  await test.step("The partner publishes a listing that has it", async () => {
    await partner.goto("/listing-form");
    await fillListingForm(partner, listing);
    // The Yes and No options aren't labelled with their field, so find the group around both.
    const yes = partner
      .getByRole("group")
      .filter({ has: partner.getByText(fieldLabel, { exact: true }) })
      .getByRole("radio", { name: "Yes" });
    await yes.click();
    await expect(yes).toBeChecked();
    await publishListing(partner, listing);
    const other = partner.getByRole("region", { name: "Other features" });
    await expect(other.getByRole("listitem").filter({ hasText: fieldLabel })).toBeVisible();
  });

  await test.step("The searcher filters by it and only that listing is left", async () => {
    await searcher.goto("/listings");
    // The seeded listings don't have the field, so there is something to narrow down.
    await expect(searcher.getByText(/^\d+ listings found$/)).toBeVisible();

    const allFilters = searcher.getByRole("button", { name: /All Filters/ });
    await waitForHydration(allFilters);
    await allFilters.click();
    const filters = searcher.getByRole("complementary", { name: "Filters" });
    const other = filters.getByRole("region", { name: "Other features" });
    await other.getByRole("button", { name: CATEGORY }).click();
    await other.getByRole("checkbox", { name: fieldLabel }).check();

    await expect(searcher.getByText("1 listing found")).toBeVisible();
    await expect(searcher.getByRole("link", { name: /^View listing:/ })).toHaveAccessibleName(
      `View listing: ${listing.street}, Kitchener`,
    );
  });
});
