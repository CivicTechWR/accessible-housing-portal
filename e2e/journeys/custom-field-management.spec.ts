import { randomUUID } from "node:crypto";

import type { Page } from "@playwright/test";

import type { CreateCustomListingFieldInput } from "../../shared/schemas/custom-listing-fields.ts";
import { expect, test } from "../fixtures.ts";
import { waitForHydration } from "./helpers.ts";

/** Adds a public, filterable Yes/No field through the admin API. */
async function createField(
  admin: Page,
  field: { label: string; category: string; sortOrder: number },
) {
  const input: CreateCustomListingFieldInput = {
    key: field.label.toLowerCase().replaceAll(" ", "_"),
    label: field.label,
    description: null,
    type: "boolean",
    category: field.category,
    appliesTo: "building",
    helpText: null,
    placeholder: null,
    publicOnly: true,
    isAccessibilityFeature: false,
    filterableOnly: true,
    required: false,
    sortOrder: field.sortOrder,
    options: null,
  };
  const response = await admin.request.post("/api/admin/custom-listing-fields", { data: input });
  expect(response.ok(), await response.text()).toBe(true);
}

/** Opens the dashboard showing only the fields whose labels contain `search`. */
async function openDashboard(admin: Page, search: string) {
  await admin.goto("/admin/custom-listing-fields");
  const searchBox = admin.getByLabel("Search fields");
  await waitForHydration(searchBox);
  await searchBox.fill(search);
}

/** Opens the searcher's filters and the group for one category. */
async function openFilterCategory(searcher: Page, category: string) {
  await searcher.goto("/listings");
  const allFilters = searcher.getByRole("button", { name: "Filters", exact: true });
  await waitForHydration(allFilters);
  await allFilters.click();
  const filters = searcher.getByRole("complementary", { name: "Filters" });
  await filters.getByRole("button", { name: category }).click();
  return filters;
}

test("an admin renames, reorders and deletes fields, and partners and searchers see it", async ({
  openPageAs,
}) => {
  const id = randomUUID().slice(0, 8);
  const category = `Journey features ${id}`;
  const [first, second, third] = ["ramp", "lift", "rail"].map((name) => `Journey ${name} ${id}`);
  const renamed = `Journey wide ramp ${id}`;
  if (!first || !second || !third) throw new Error("Expected three field labels.");

  const admin = await openPageAs("admin");
  const partner = await openPageAs("partner");
  const searcher = await openPageAs("searcher");
  await createField(admin, { label: first, category, sortOrder: 1 });
  await createField(admin, { label: second, category, sortOrder: 2 });
  await createField(admin, { label: third, category, sortOrder: 3 });
  await openDashboard(admin, id);
  const feedback = admin.getByRole("status");
  const dragHandle = (label: string) =>
    admin.getByRole("button", { name: `Select or drag ${label} to reorder` });

  await test.step("Rename the first field", async () => {
    await admin.getByRole("button", { name: `Edit ${first}`, exact: true }).click();
    const sheet = admin.getByRole("dialog", { name: first });
    await sheet.getByLabel("Label", { exact: true }).fill(renamed);
    await sheet.getByRole("button", { name: "Save changes" }).click();
    await expect(feedback).toHaveText("Custom field updated.");
    await expect(admin.getByRole("button", { name: `Edit ${renamed}`, exact: true })).toBeVisible();
  });

  await test.step("Drag the third field above the renamed one", async () => {
    // Rows have no role. The handle's grandparent is the row, which takes the drop; dropping near
    // its top edge inserts above it.
    const renamedRow = dragHandle(renamed).locator("xpath=../..");
    await dragHandle(third).dragTo(renamedRow, { targetPosition: { x: 200, y: 4 } });
    await expect(feedback).toHaveText("Custom field order updated.");
  });

  await test.step("Delete the second field", async () => {
    await admin.getByRole("button", { name: `More actions for ${second}` }).click();
    await admin.getByRole("menuitem", { name: "Delete field" }).click();
    await admin
      .getByRole("dialog", { name: "Delete custom field" })
      .getByRole("button", { name: "Delete field" })
      .click();
    await expect(feedback).toHaveText("Custom field deleted.");
  });

  await test.step("The admin's changes stick after a reload", async () => {
    await openDashboard(admin, id);
    const handleNames = () =>
      admin
        .getByRole("button", { name: /^Select or drag / })
        .evaluateAll((handles) => handles.map((handle) => handle.getAttribute("aria-label")));
    await expect
      .poll(handleNames)
      .toEqual([`Select or drag ${third} to reorder`, `Select or drag ${renamed} to reorder`]);
  });

  await test.step("The partner's listing form shows the new names and order", async () => {
    await partner.goto("/listing-form");
    await waitForHydration(partner.getByLabel("Title *", { exact: true }));
    // Only the first category starts open.
    await partner.getByRole("button", { name: new RegExp(`^${category}`) }).click();
    const fields = partner.getByRole("switch", { name: new RegExp(id) });
    await expect(fields).toHaveCount(2);
    await expect(fields.nth(0)).toHaveAccessibleName(third);
    await expect(fields.nth(1)).toHaveAccessibleName(renamed);
  });

  await test.step("The searcher can filter by the renamed field but not the deleted one", async () => {
    const filters = await openFilterCategory(searcher, category);
    await expect(filters.getByRole("checkbox", { name: new RegExp(id) })).toHaveCount(2);
    await expect(filters.getByRole("checkbox", { name: renamed })).toBeVisible();
    await expect(filters.getByRole("checkbox", { name: third })).toBeVisible();
  });
});

test("an admin bulk-edits fields to stop searchers filtering by them", async ({ openPageAs }) => {
  const id = randomUUID().slice(0, 8);
  const category = `Journey bulk ${id}`;
  const labels = [`Journey sauna ${id}`, `Journey gym ${id}`];

  const admin = await openPageAs("admin");
  const searcher = await openPageAs("searcher");
  for (const [index, label] of labels.entries()) {
    await createField(admin, { label, category, sortOrder: index + 1 });
  }

  await test.step("Searchers can filter by both fields", async () => {
    const filters = await openFilterCategory(searcher, category);
    await expect(filters.getByRole("checkbox", { name: new RegExp(id) })).toHaveCount(2);
  });

  await test.step("The admin selects both and makes them not filterable", async () => {
    await openDashboard(admin, id);
    for (const label of labels) {
      const handle = admin.getByRole("button", { name: `Select or drag ${label} to reorder` });
      await handle.click();
      await expect(handle).toHaveAttribute("aria-pressed", "true");
    }
    await admin.getByRole("button", { name: "Bulk edit" }).click();

    const dialog = admin.getByRole("dialog", { name: "Bulk edit fields" });
    await dialog.getByRole("checkbox", { name: "Set filterable" }).check();
    // The bulk edit selects have no labels, so find this one by the value it shows.
    await dialog
      .getByRole("combobox")
      .filter({ hasText: /^Filterable$/ })
      .click();
    await admin.getByRole("option", { name: "Not filterable" }).click();
    await dialog.getByRole("button", { name: "Apply bulk edit" }).click();
    await expect(
      admin.getByRole("status").filter({ hasText: "2 custom fields updated." }),
    ).toBeVisible();
    // Rows only mark the exceptions, such as a field searchers can't filter by.
    for (const label of labels) {
      const row = admin
        .getByRole("button", { name: `Select or drag ${label} to reorder` })
        .locator("xpath=../..");
      await expect(row.getByText("Not filterable", { exact: true })).toBeVisible();
    }
  });

  await test.step("The fields are gone from the searcher's filters", async () => {
    await searcher.goto("/listings");
    const allFilters = searcher.getByRole("button", { name: "Filters", exact: true });
    await waitForHydration(allFilters);
    await allFilters.click();
    const filters = searcher.getByRole("complementary", { name: "Filters" });
    // A seeded category, so the groups have loaded before checking that one is missing.
    const access = filters.getByRole("region", { name: "Accessibility features" });
    await expect(access.getByRole("button", { name: "Building amenities" })).toBeVisible();
    await expect(filters.getByRole("button", { name: category })).toHaveCount(0);
  });
});
