import { expect, test } from "../fixtures.ts";
import { addVirtualAuthenticator, manageAccountSection, waitForHydration } from "./helpers.ts";

test("a user adds a passkey, signs in with it, and removes it", async ({ openPageAs }) => {
  const page = await openPageAs("searcher");
  await addVirtualAuthenticator(page);
  const passkeys = manageAccountSection(page, "Passkeys");

  const signOutAndUsePasskey = async () => {
    const accountMenu = page.getByRole("button", { name: "Open account menu" });
    await waitForHydration(accountMenu);
    await accountMenu.click();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();

    await page.goto("/sign-in?callbackUrl=/manage-account");
    const signIn = page.getByRole("button", { name: "Sign in with a passkey" });
    await waitForHydration(signIn);
    await signIn.click();
  };

  await test.step("The user adds a passkey from Manage account", async () => {
    await page.goto("/manage-account");
    const name = passkeys.getByLabel("Passkey name");
    await waitForHydration(name);
    await name.fill("Work laptop");
    await passkeys.getByRole("button", { name: "Add passkey" }).click();
    await expect(passkeys.getByText("Passkey added.")).toBeVisible();
    await expect(passkeys.getByRole("listitem").filter({ hasText: "Work laptop" })).toBeVisible();
  });

  await test.step("After signing out, the passkey signs the user back in", async () => {
    await signOutAndUsePasskey();
    await expect(page).toHaveURL("/manage-account");
  });

  await test.step("Once removed, the passkey no longer signs in", async () => {
    const remove = passkeys
      .getByRole("listitem")
      .filter({ hasText: "Work laptop" })
      .getByRole("button", { name: "Remove" });
    await waitForHydration(remove);
    await remove.click();
    await expect(page.getByText("Passkey removed.")).toBeVisible();
    await expect(passkeys.getByText("No passkeys added yet.")).toBeVisible();

    // The device still holds the passkey, but the app no longer accepts it.
    await signOutAndUsePasskey();
    await expect(
      page.getByText("Passkey sign-in wasn't completed. You can try again."),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
