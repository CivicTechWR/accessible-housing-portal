import { randomUUID } from "node:crypto";

import { createAccount } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import { fillListingForm, publishListing, submitSignInForm, waitForHydration } from "./helpers.ts";

test("a partner deletes their account and their listing goes with it", async ({ openPageAs }) => {
  const id = randomUUID().slice(0, 8);
  const listing = { title: `Leaving apartment ${id}`, street: `${id} Deleted Street` };
  const account = await createAccount("partner");

  const partner = await openPageAs("anonymous");
  const searcher = await openPageAs("searcher");
  let listingPath = "";

  await test.step("The partner signs in and publishes a listing", async () => {
    await partner.goto("/sign-in?callbackUrl=/listing-form");
    await submitSignInForm(partner, account);
    await fillListingForm(partner, listing);
    await publishListing(partner, listing);
    listingPath = new URL(partner.url()).pathname;
  });

  await test.step("The searcher can open the listing", async () => {
    await searcher.goto(listingPath);
    await expect(searcher.getByRole("heading", { name: listing.title, exact: true })).toBeVisible();
  });

  await test.step("The partner deletes their account", async () => {
    await partner.goto("/manage-account");
    const deleteAccount = partner.getByRole("button", { name: "Delete account" });
    await waitForHydration(deleteAccount);
    await deleteAccount.click();
    const dialog = partner.getByRole("alertdialog", { name: "Delete your account?" });
    await expect(dialog).toContainText(
      "This also deletes your 1 property and 1 listing, including their photos.",
    );
    // Focus starts on Cancel, so pressing Enter straight away closes the dialog and deletes nothing.
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await partner.keyboard.press("Enter");
    await expect(dialog).toBeHidden();

    await deleteAccount.click();
    await dialog.getByLabel("Current password").fill(account.password);
    await dialog.getByRole("button", { name: "Delete account" }).click();
    await expect(partner.getByText("Your account has been deleted.")).toBeVisible();
  });

  await test.step("The listing is gone for the searcher", async () => {
    await searcher.goto(listingPath);
    await expect(searcher.getByRole("heading", { name: "Listing not found" })).toBeVisible();
  });

  await test.step("The old email and password no longer sign in", async () => {
    await submitSignInForm(partner, account);
    await expect(partner.getByText("Invalid email or password")).toBeVisible();
  });
});
