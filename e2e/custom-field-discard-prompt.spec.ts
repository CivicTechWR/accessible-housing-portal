import { expect, test } from "./fixtures.ts";
import { waitForHydration } from "./journeys/helpers.ts";
import { storageStatePath } from "./settings.ts";

// Closing the Add custom field dialog with unsaved changes asks first. Nothing is saved here, so
// it runs with the other specs on the seeded database. Admin screens aren't designed for mobile.

test.use({ storageState: storageStatePath("admin") });

test(
  "closing Add custom field with unsaved changes asks before discarding them",
  { tag: "@desktop-only" },
  async ({ page }) => {
    await page.goto("/admin/custom-listing-fields");
    const addField = page.getByRole("button", { name: "Add field" });
    await waitForHydration(addField);
    await addField.click();

    const editor = page.getByRole("dialog", { name: "Add custom field" });
    const discardPrompt = page.getByRole("dialog", { name: "Discard this field?" });
    const label = editor.getByLabel("Label *");
    await label.fill("Unsaved field");

    await page.keyboard.press("Escape");
    await expect(discardPrompt).toBeVisible();
    await discardPrompt.getByRole("button", { name: "Keep editing" }).click();
    await expect(discardPrompt).toBeHidden();
    await expect(label).toHaveValue("Unsaved field");

    await page.keyboard.press("Escape");
    await discardPrompt.getByRole("button", { name: "Discard changes" }).click();
    await expect(editor).toBeHidden();

    await addField.click();
    await expect(editor.getByLabel("Label *")).toHaveValue("");
  },
);
