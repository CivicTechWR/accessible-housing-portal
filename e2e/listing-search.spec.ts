import { expect, test } from "./fixtures.ts";
import { waitForHydration } from "./journeys/helpers.ts";
import { E2E_SEEDED_LISTING_ID, storageStatePath } from "./settings.ts";

// Searching and browsing the seeded listings. Nothing here saves data, so these run with the
// screenshot specs on the seeded database, and the counts below are the five seeded listings.

test.use({ storageState: storageStatePath("searcher") });

const listingCount = (count: number) => `${count} listing${count === 1 ? "" : "s"}`;

test("filters narrow the listings and Clear brings them all back", async ({ page, isMobile }) => {
  await page.goto("/listings");
  await expect(page.getByText(listingCount(5), { exact: true })).toBeVisible();

  // Phones open a bottom sheet with its own Clear and a button that shows the live count.
  const open = page.getByRole("button", { name: "Filters", exact: true });
  const filters = isMobile
    ? page.getByRole("dialog", { name: "Filters" })
    : page.getByRole("complementary", { name: "Filters" });
  const expectCount = (count: number) =>
    isMobile
      ? expect(filters.getByRole("button", { name: `Show ${listingCount(count)}` })).toBeVisible()
      : expect(page.getByText(listingCount(count), { exact: true })).toBeVisible();
  await waitForHydration(open);
  await open.click();

  await test.step("Two bedrooms, then a maximum rent of $1,800", async () => {
    // Bedrooms and Bathrooms both offer 1 to 4+, and neither group is named (#650). Bedrooms
    // comes first.
    await filters.getByRole("radio", { name: "2", exact: true }).first().click();
    await expectCount(2);
    // The price inputs are named only by their placeholders (#589).
    await filters.getByRole("spinbutton", { name: "Max" }).fill("1800");
    await expectCount(1);
  });

  await test.step("Clear removes every filter", async () => {
    await filters.getByRole("button", { name: "Clear" }).click();
    await expectCount(5);
    await expect(filters.getByRole("spinbutton", { name: "Max" })).toHaveValue("");
  });

  await test.step("An accessibility feature narrows them again", async () => {
    await filters
      .getByRole("region", { name: "Accessibility features" })
      .getByRole("button", { name: "Entry & exterior" })
      .click();
    await filters.getByRole("checkbox", { name: "Main entrance is barrier-free" }).check();
    await expectCount(2);
    if (isMobile) await filters.getByRole("button", { name: `Show ${listingCount(2)}` }).click();
    await expect(page.getByText(listingCount(2), { exact: true })).toBeVisible();
  });
});

test("a map pin opens the listing's card, which links to its page", async ({ page, isMobile }) => {
  await page.goto("/listings");
  if (isMobile) {
    // Phones swap the list for the map with one floating button.
    const showMap = page.getByRole("button", { name: "Show map" });
    await waitForHydration(showMap);
    await showMap.click();
    await expect(page.getByRole("button", { name: "Show list" })).toBeVisible();
  } else {
    const mapView = page.getByRole("radio", { name: "Map", exact: true });
    // A click before hydration does nothing, so retry until the view actually switches.
    await expect(async () => {
      await mapView.click();
      await expect(mapView).toBeChecked({ timeout: 1_000 });
    }).toPass();
  }

  // The seeded pins sit close together, so use the keyboard rather than a click that could land
  // on a neighbouring pin.
  const pin = page.getByRole("button", { name: /^\$1,710 per month, / });
  const card = page.getByRole("dialog", { name: /^Listing at / });
  // At the zoom that fits every listing, this pin shares a cluster with its neighbours, and how
  // many depends on the screen width. Pressing a cluster zooms in to its listings, which can
  // still leave a smaller cluster, so keep pressing until the pin shows.
  const cluster = page.getByRole("button", { name: /^\d+ listings here\./ });
  await expect(pin.or(cluster).first()).toBeVisible();
  await expect(async () => {
    if (!(await pin.isVisible())) await cluster.first().press("Enter", { timeout: 2_000 });
    await expect(pin).toBeVisible({ timeout: 2_000 });
  }).toPass();
  await pin.press("Enter");
  await expect(card).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await expect(pin).toBeFocused();

  await pin.press("Enter");
  await card.getByRole("link", { name: /^View listing:/ }).click();
  await expect(page.getByRole("heading", { name: "90 Queen South Residences" })).toBeVisible();
});

test("Apply asks before sending the searcher to the application site", async ({ page }) => {
  const applicationUrl = "https://example.com/?demo-application=main-st-apartments";
  await page.goto(`/listings/${E2E_SEEDED_LISTING_ID}`);
  const apply = page.getByRole("button", { name: "Apply", exact: true });
  const confirm = page.getByRole("dialog", { name: /^Leaving / });

  await waitForHydration(apply);
  await apply.click();
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(confirm).toBeHidden();
  await expect(page).toHaveURL(`/listings/${E2E_SEEDED_LISTING_ID}`);

  // The fixtures block requests that leave the app, so check the navigation starts.
  await apply.click();
  const leaving = page.waitForRequest(applicationUrl);
  await confirm.getByRole("button", { name: "Confirm" }).click();
  await leaving;
});

test("the photo lightbox moves between photos and closes back to the listing", async ({
  page,
  isMobile,
}) => {
  await page.goto(`/listings/${E2E_SEEDED_LISTING_ID}`);
  // Phones show the photos in a carousel, and wider screens in a grid.
  const open = page.getByRole("button", {
    name: isMobile ? "View image 1 of 3 larger" : "Open photo 1 of 3",
  });
  await waitForHydration(open);
  await open.click();

  const lightbox = page.getByRole("dialog");
  // Only the current photo is exposed; the others are hidden from assistive tech. The icons are
  // unnamed images too, so match on having a name.
  const photo = lightbox.getByRole("img", { name: /\S/ });
  await expect(photo).toHaveAccessibleName(/Bright apartment living room/);

  await lightbox.getByRole("button", { name: "Next image" }).click();
  await expect(photo).toHaveAccessibleName(/Open-concept living area/);
  await page.keyboard.press("ArrowLeft");
  await expect(photo).toHaveAccessibleName(/Bright apartment living room/);
  // It loops, so going back from the first photo shows the last.
  await page.keyboard.press("ArrowLeft");
  await expect(photo).toHaveAccessibleName(/Primary bedroom/);

  await page.keyboard.press("Escape");
  await expect(lightbox).toBeHidden();
  await expect(open).toBeFocused();
});
