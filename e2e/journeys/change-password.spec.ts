import { createAccount } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import {
  manageAccountSection,
  signInToManageAccount,
  submitSignInForm,
  waitForHydration,
  isSignInReturningToManageAccount,
} from "./helpers.ts";

test("a user changes their password, which signs out their other devices", async ({
  openPageAs,
}) => {
  const account = await createAccount("searcher");
  const newPassword = "journey-changed-password";
  const laptop = await openPageAs("anonymous");
  const phone = await openPageAs("anonymous");
  await signInToManageAccount(laptop, account);
  await signInToManageAccount(phone, account);

  const section = manageAccountSection(laptop, "Password");
  const changePassword = async (currentPassword: string) => {
    const current = section.getByLabel("Current password");
    await waitForHydration(current);
    await current.fill(currentPassword);
    await section.getByLabel("New password, 12 to 128 characters").fill(newPassword);
    await section.getByLabel("Confirm new password").fill(newPassword);
    await section.getByRole("button", { name: "Change password" }).click();
  };

  await test.step("A wrong current password is pointed out", async () => {
    await changePassword("not-the-current-password");
    await expect(section.getByRole("alert")).toHaveText("Your current password is incorrect.");
    await expect(section.getByLabel("Current password")).toBeFocused();
  });

  await test.step("The right one changes it and signs out the other device", async () => {
    await changePassword(account.password);
    await expect(
      laptop.getByText("Password changed. Other sessions have been signed out."),
    ).toBeVisible();

    await laptop.reload();
    await expect(laptop).toHaveURL("/manage-account");
    await phone.reload();
    await expect(phone).toHaveURL(isSignInReturningToManageAccount);
  });

  await test.step("Only the new password signs in", async () => {
    await submitSignInForm(phone, account);
    await expect(phone.getByText("Invalid email or password")).toBeVisible();
    await submitSignInForm(phone, { email: account.email, password: newPassword });
    await expect(phone).toHaveURL("/manage-account");
  });
});
