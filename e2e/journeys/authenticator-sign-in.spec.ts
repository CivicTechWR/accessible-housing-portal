import { createAccount } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import {
  authenticatorCode,
  signInToManageAccount,
  submitSignInForm,
  turnOnAuthenticator,
} from "./helpers.ts";

test("a user turns on an authenticator app and signs in with a code from it", async ({
  openPageAs,
}) => {
  const account = await createAccount("searcher");
  const page = await openPageAs("anonymous");
  let setupKey = "";

  await test.step("The user sets up the authenticator from Manage account", async () => {
    await signInToManageAccount(page, account);
    ({ setupKey } = await turnOnAuthenticator(page, account.password));
  });

  await test.step("Signing in on another device asks for a code after the password", async () => {
    const otherDevice = await openPageAs("anonymous");
    await otherDevice.goto("/sign-in?callbackUrl=/manage-account");
    await submitSignInForm(otherDevice, account);
    await expect(otherDevice.getByRole("heading", { name: "Verify your sign-in" })).toBeVisible();

    await otherDevice.getByLabel("Authenticator code").fill(authenticatorCode(setupKey));
    await otherDevice.getByRole("button", { name: "Verify", exact: true }).click();
    await expect(otherDevice).toHaveURL("/manage-account");
  });
});
