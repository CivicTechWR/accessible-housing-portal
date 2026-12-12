import { randomUUID } from "node:crypto";

import type { Page } from "@playwright/test";

import { createAccount } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import { openEmail, saveNewPassword, submitSignInForm, waitForHydration } from "./helpers.ts";

// The proxy encodes the callback URL and the page's own redirect doesn't, so accept both.
const SIGNED_OUT_OF_MANAGE_ACCOUNT = /\/sign-in\?callbackUrl=(%2F|\/)manage-account$/;

/** Opens the Manage user dialog for an account from the user directory. */
async function openManageUser(admin: Page, email: string) {
  await admin.goto("/admin/users");
  // The directory is paged, so search for the account rather than hoping it's on the first page.
  const search = admin.getByLabel("Search users");
  await waitForHydration(search);
  await search.fill(email);
  // The account's name is a button that opens the dialog.
  await admin
    .getByRole("row")
    .filter({ hasText: email })
    .getByRole("button", { name: /^Manage / })
    .click();
  const dialog = admin.getByRole("dialog", { name: "Manage user" });
  await expect(dialog).toContainText(email);
  return dialog;
}

test("an admin renames a searcher, makes them a lister, then suspends them", async ({
  openPageAs,
}) => {
  const person = await createAccount("searcher");
  const newName = `Renamed lister ${randomUUID().slice(0, 8)}`;
  const personPage = await openPageAs("anonymous");
  const admin = await openPageAs("admin");

  await test.step("As a searcher, the person can't open the listing form", async () => {
    await personPage.goto("/sign-in?callbackUrl=/listing-form");
    await submitSignInForm(personPage, person);
    await expect(
      personPage.getByRole("heading", { name: "Listing author access required" }),
    ).toBeVisible();
  });

  const dialog = await openManageUser(admin, person.email);

  await test.step("The admin changes the name and role", async () => {
    await dialog.getByLabel("Name").fill(newName);
    await dialog.getByRole("combobox", { name: "Role" }).click();
    await admin.getByRole("option", { name: "Housing provider" }).click();
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog.getByRole("status")).toHaveText("Account updated.");
  });

  await test.step("The person can now list housing, under the new name", async () => {
    await personPage.reload();
    await expect(personPage.getByLabel("Title *", { exact: true })).toBeVisible();
    await expect(personPage.getByRole("button", { name: "Open account menu" })).toContainText(
      newName,
    );
  });

  await test.step("Suspending the account signs the person out and keeps them out", async () => {
    await dialog.getByRole("combobox", { name: "Status" }).click();
    await admin.getByRole("option", { name: "Suspended" }).click();
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog.getByRole("status")).toHaveText("Account updated.");

    await personPage.goto("/manage-account");
    await expect(personPage).toHaveURL(SIGNED_OUT_OF_MANAGE_ACCOUNT);
    await submitSignInForm(personPage, person);
    await expect(
      personPage.getByText("This account is not active. Contact an administrator."),
    ).toBeVisible();
  });
});

test("an admin signs out a person's devices and sends them a password reset", async ({
  openPageAs,
}) => {
  const person = await createAccount("searcher");
  const newPassword = "a password the admin never sees";
  const personPage = await openPageAs("anonymous");
  const admin = await openPageAs("admin");

  await personPage.goto("/sign-in?callbackUrl=/manage-account");
  await submitSignInForm(personPage, person);
  await expect(personPage).toHaveURL("/manage-account");
  const dialog = await openManageUser(admin, person.email);

  await test.step("Signing out all devices ends the person's session", async () => {
    await dialog.getByRole("button", { name: "Sign out all devices" }).click();
    await expect(dialog.getByRole("status")).toHaveText("All sessions revoked.");
    await personPage.reload();
    await expect(personPage).toHaveURL(SIGNED_OUT_OF_MANAGE_ACCOUNT);
  });

  await test.step("The reset email lets the person choose a new password", async () => {
    await dialog.getByRole("button", { name: "Send password reset" }).click();
    await expect(dialog.getByRole("status")).toHaveText("Email queued.");

    await openEmail(personPage, { to: person.email, subject: /^Reset your .+ password$/ });
    await personPage.getByRole("link", { name: "Reset password" }).click();
    await saveNewPassword(personPage, newPassword);
    await submitSignInForm(personPage, { email: person.email, password: newPassword });
    await expect(personPage.getByRole("button", { name: "Open account menu" })).toContainText(
      person.fullName,
    );
  });
});
