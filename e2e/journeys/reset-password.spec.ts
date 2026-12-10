import { createAccount } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import { openEmail, saveNewPassword, submitSignInForm, waitForHydration } from "./helpers.ts";

test("a user resets a forgotten password and signs in with the new one", async ({ openPageAs }) => {
  const account = await createAccount("searcher");
  const newPassword = "a new password they will remember";
  const page = await openPageAs("anonymous");

  await test.step("Ask for a reset link", async () => {
    await page.goto("/sign-in");
    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page.getByRole("heading", { name: "Forgot password?" })).toBeVisible();
    const email = page.getByLabel("Email", { exact: true });
    await waitForHydration(email);
    await email.fill(account.email);
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(
      page.getByText("If an account matches that address, we'll email you a reset link."),
    ).toBeVisible();
  });

  await test.step("Open the link in the email and set a new password", async () => {
    await openEmail(page, { to: account.email, subject: /^Reset your .+ password$/ });
    await page.getByRole("link", { name: "Reset password" }).click();
    await saveNewPassword(page, newPassword);
  });

  await test.step("The old password no longer works", async () => {
    await submitSignInForm(page, account);
    await expect(page.getByText("Invalid email or password")).toBeVisible();
  });

  await test.step("The new password signs in", async () => {
    await submitSignInForm(page, { email: account.email, password: newPassword });
    await expect(page.getByRole("button", { name: "Open account menu" })).toContainText(
      account.fullName,
    );
  });
});
