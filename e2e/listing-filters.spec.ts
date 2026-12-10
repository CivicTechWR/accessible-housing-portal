import { expect, test } from "./fixtures.ts";
import { waitForHydration } from "./journeys/helpers.ts";
import { storageStatePath } from "./settings.ts";

// Every view on the listings page must keep every filter reachable. Phones open a bottom sheet
// from the "Filters" icon button; wider screens open a side panel from "All Filters".
// PR #526 hid the search-bar price on phones while the sheet only rendered beside the list,
// so Map view on a phone had no filters at all. This loops over views so that can't recur.

test.use({ storageState: storageStatePath("searcher") });

const FILTER_LABELS = ["Min Price", "Max Price", "Bedrooms", "Bathrooms"];

for (const view of ["List", "Map", "Split"] as const) {
  test(`filters are reachable in ${view} view`, async ({ page, isMobile }) => {
    test.skip(isMobile && view === "Split", "Phones have no Split view.");

    await page.goto("/listings");
    const viewOption = page.getByRole("radio", { name: view, exact: true });
    // A click before hydration does nothing, so retry until the view actually switches.
    await expect(async () => {
      await viewOption.click();
      await expect(viewOption).toBeChecked({ timeout: 1_000 });
    }).toPass();

    const openButton = isMobile
      ? page.getByRole("button", { name: "Filters", exact: true })
      : page.getByRole("button", { name: /All Filters/ });
    await expect(openButton).toBeVisible();
    await openButton.click();

    const filters = isMobile
      ? page.getByRole("dialog", { name: "Filters" })
      : page.getByRole("complementary", { name: "Filters" });
    await expect(filters).toBeVisible();
    for (const label of FILTER_LABELS) {
      await filters.getByText(label, { exact: true }).scrollIntoViewIfNeeded();
      await expect(filters.getByText(label, { exact: true })).toBeVisible();
    }

    if (isMobile) {
      // The sheet closes with Escape and hands focus back to the button that opened it.
      await page.keyboard.press("Escape");
      await expect(filters).toBeHidden();
      await expect(openButton).toBeFocused();
    }
  });
}

// Issue #594: typing updated `?location=` on every keystroke, and late URL updates overwrote the
// box mid-word ("Waterloo" became "aterloo"). The search now runs only when it's submitted.
test("the search box keeps every character and searches on Enter", async ({ page }) => {
  await page.goto("/listings");
  const searchBox = page.getByRole("searchbox", { name: /Search city, address, or building/ });
  // Typing before hydration is lost when React takes over the input.
  await waitForHydration(searchBox);

  await searchBox.pressSequentially("Waterloo", { delay: 55 });

  await expect(searchBox).toHaveValue("Waterloo");
  await expect(page).not.toHaveURL(/location=/);

  await searchBox.press("Enter");

  await expect(page).toHaveURL(/location=Waterloo/);
  await expect(searchBox).toHaveValue("Waterloo");
  // The new count is read out, so screen reader users know the search ran.
  await expect(page.getByRole("status").filter({ hasText: /listings? found$/ })).toBeVisible();

  // Emptying the box, as the browser's clear button does, clears the search without a submit.
  await searchBox.fill("");

  await expect(page).not.toHaveURL(/location=/);
});

test("the Search button searches, and one Back returns to the previous search", async ({
  page,
}) => {
  await page.goto("/listings?location=Kitchener");
  const search = page.getByRole("search");
  const searchBox = search.getByRole("searchbox");
  await waitForHydration(searchBox);

  await searchBox.fill("Guelph");
  await search.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/location=Guelph/);
  // Submitting the same search again adds no history entry, so one Back is enough.
  await searchBox.press("Enter");

  await page.goBack();

  await expect(page).toHaveURL(/location=Kitchener/);
  await expect(searchBox).toHaveValue("Kitchener");
});
