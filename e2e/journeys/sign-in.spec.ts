import { createAccount } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import { submitSignInForm, waitForHydration } from "./helpers.ts";

test("a searcher signs in, is kept out of other roles' pages, and signs out", async ({
  openPageAs,
}) => {
  const account = await createAccount("searcher");
  const page = await openPageAs("anonymous");
  const accountMenu = page.getByRole("button", { name: "Open account menu" });

  await test.step("A signed-out visitor is sent to sign in", async () => {
    await page.goto("/listings");
    await expect(page).toHaveURL("/sign-in?callbackUrl=%2Flistings");
  });

  await test.step("Signing in returns to the page that was asked for", async () => {
    await submitSignInForm(page, account);
    await expect(page).toHaveURL("/listings");
    await page.reload();
    await expect(page).toHaveURL("/listings");
    await expect(accountMenu).toContainText(account.fullName);
  });

  await test.step("The admin pages are closed to a searcher", async () => {
    for (const path of ["/admin/users", "/admin/invite", "/admin/custom-listing-fields"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Admin access required" })).toBeVisible();
    }
  });

  await test.step("The listing form is closed to a searcher", async () => {
    await page.goto("/listing-form");
    await expect(
      page.getByRole("heading", { name: "Listing author access required" }),
    ).toBeVisible();
  });

  await test.step("Signing out closes the protected pages again", async () => {
    await waitForHydration(accountMenu);
    await accountMenu.click();
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByRole("link", { name: "Sign in", exact: true })).toBeVisible();
    await page.goto("/listings");
    await expect(page).toHaveURL("/sign-in?callbackUrl=%2Flistings");
  });
});
