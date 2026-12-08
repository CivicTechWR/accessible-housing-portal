import { expect, test } from "../fixtures.ts";
import { addVirtualAuthenticator, waitForHydration } from "./helpers.ts";

test("a user adds a passkey and signs in with it instead of a password", async ({ openPageAs }) => {
  const page = await openPageAs("searcher");
  await addVirtualAuthenticator(page);

  await test.step("The user adds a passkey from Manage account", async () => {
    await page.goto("/manage-account");
    const name = page.getByLabel("Passkey name");
    await waitForHydration(name);
    await name.fill("Work laptop");
    await page.getByRole("button", { name: "Add passkey" }).click();
    await expect(page.getByText("Passkey added.")).toBeVisible();
    await expect(page.getByRole("listitem").filter({ hasText: "Work laptop" })).toBeVisible();
  });

  await test.step("After signing out, the passkey signs the user back in", async () => {
    const accountMenu = page.getByRole("button", { name: "Open account menu" });
    await accountMenu.click();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();

    await page.goto("/sign-in?callbackUrl=/manage-account");
    const signIn = page.getByRole("button", { name: "Sign in with a passkey" });
    await waitForHydration(signIn);
    await signIn.click();
    await expect(page).toHaveURL("/manage-account");
  });
});
