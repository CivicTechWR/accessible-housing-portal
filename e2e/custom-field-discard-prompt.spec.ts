import { expect, test } from "./fixtures.ts";
import { waitForHydration } from "./journeys/helpers.ts";
import { storageStatePath } from "./settings.ts";

// Closing the Add Custom Field dialog with unsaved changes asks first. Nothing is saved here, so
// it runs with the other specs on the seeded database. Admin screens aren't designed for mobile.

test.use({ storageState: storageStatePath("admin") });

test(
  "closing Add Custom Field with unsaved changes asks before discarding them",
  { tag: "@desktop-only" },
  async ({ page }) => {
    await page.goto("/admin/custom-listing-fields");
    const addField = page.getByRole("button", { name: "Add Field" });
    await waitForHydration(addField);
    await addField.click();

    const editor = page.getByRole("dialog", { name: "Add Custom Field" });
    const discardPrompt = page.getByRole("dialog", { name: "Discard Custom Field?" });
    const label = editor.getByLabel("Label *");
    await label.fill("Unsaved field");

    await page.keyboard.press("Escape");
    await expect(discardPrompt).toBeVisible();
    await discardPrompt.getByRole("button", { name: "Keep Editing" }).click();
    await expect(discardPrompt).toBeHidden();
    await expect(label).toHaveValue("Unsaved field");

    await page.keyboard.press("Escape");
    await discardPrompt.getByRole("button", { name: "Discard Changes" }).click();
    await expect(editor).toBeHidden();

    await addField.click();
    await expect(editor.getByLabel("Label *")).toHaveValue("");
  },
);
