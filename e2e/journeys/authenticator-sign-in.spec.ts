import { createAccount } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import { authenticatorCode, submitSignInForm, waitForHydration } from "./helpers.ts";

test("a user turns on an authenticator app and signs in with a code from it", async ({
  openPageAs,
}) => {
  const account = await createAccount("searcher");
  const page = await openPageAs("anonymous");
  let setupKey = "";

  await test.step("The user sets up the authenticator from Manage account", async () => {
    await page.goto("/sign-in?callbackUrl=/manage-account");
    await submitSignInForm(page, account);
    await expect(page).toHaveURL("/manage-account");

    // The page's sections have headings but aren't labelled regions, so find this one by its heading.
    const section = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: "Authenticator app" }) });
    const password = section.getByLabel("Current password");
    await waitForHydration(password);
    await password.fill(account.password);
    await section.getByRole("button", { name: "Set up authenticator" }).click();

    await section.getByText("Enter setup key manually").click();
    setupKey = (await section.getByRole("code").textContent()) ?? "";
    await section.getByLabel("Authenticator code").fill(authenticatorCode(setupKey));
    await section.getByRole("button", { name: "Verify and enable" }).click();
    await expect(
      page.getByText("Authenticator verification enabled. Save your recovery codes."),
    ).toBeVisible();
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
