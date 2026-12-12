import { createAccount } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import {
  manageAccountSection,
  signInToManageAccount,
  submitSignInForm,
  turnOnAuthenticator,
  waitForHydration,
} from "./helpers.ts";

test("a user signs in with a recovery code, then turns the authenticator off", async ({
  openPageAs,
}) => {
  const account = await createAccount("searcher");
  const page = await openPageAs("anonymous");
  let recoveryCode = "";

  const signInWithRecoveryCode = async () => {
    const device = await openPageAs("anonymous");
    await device.goto("/sign-in?callbackUrl=/manage-account");
    await submitSignInForm(device, account);
    await expect(device.getByRole("heading", { name: "Verify your sign-in" })).toBeVisible();
    await device.getByRole("button", { name: "Use a recovery code" }).click();
    await device.getByLabel("Recovery code").fill(recoveryCode);
    await device.getByRole("button", { name: "Verify", exact: true }).click();
    return device;
  };

  await test.step("The user turns on the authenticator", async () => {
    await signInToManageAccount(page, account);
    const { recoveryCodes } = await turnOnAuthenticator(page, account.password);
    expect(recoveryCodes.length).toBeGreaterThan(0);
    recoveryCode = recoveryCodes[0] ?? "";
  });

  await test.step("A recovery code stands in for the authenticator, once", async () => {
    const device = await signInWithRecoveryCode();
    await expect(device).toHaveURL("/manage-account");

    const nextDevice = await signInWithRecoveryCode();
    await expect(nextDevice.getByRole("alert")).toBeVisible();
    await expect(nextDevice.getByRole("heading", { name: "Verify your sign-in" })).toBeVisible();
  });

  await test.step("With the authenticator off, a password alone signs in", async () => {
    // Reload so the page knows the authenticator is on and offers to turn it off.
    await page.reload();
    const section = manageAccountSection(page, "Authenticator app");
    // The first Disable authenticator asks for the password, and the second confirms.
    const disable = section.getByRole("button", { name: "Disable authenticator" });
    await waitForHydration(disable);
    await disable.click();
    await section.getByLabel("Current password", { exact: true }).fill(account.password);
    await disable.click();
    await expect(page.getByText("Authenticator verification disabled.")).toBeVisible();

    await signInToManageAccount(await openPageAs("anonymous"), account);
  });
});
