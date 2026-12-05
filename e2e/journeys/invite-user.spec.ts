import { randomUUID } from "node:crypto";

import { expect, test } from "../fixtures.ts";
import { openEmail, saveNewPassword, submitSignInForm, waitForHydration } from "./helpers.ts";

test("an admin invites a partner, who sets up the account and signs in", async ({ openPageAs }) => {
  const id = randomUUID();
  const invitee = {
    email: `journey-invitee-${id}@homehub.test`,
    fullName: `Invitee ${id.slice(0, 8)}`,
    password: "a password the invitee chose",
  };

  const adminPage = await openPageAs("admin");
  const inviteePage = await openPageAs("anonymous");

  await test.step("The admin sends the invitation", async () => {
    await adminPage.goto("/admin/invite");
    const name = adminPage.getByLabel("Name", { exact: true });
    await waitForHydration(name);
    await name.fill(invitee.fullName);
    await adminPage.getByLabel("Email", { exact: true }).fill(invitee.email);
    await adminPage.getByRole("combobox", { name: "Invite as" }).click();
    await adminPage.getByRole("option", { name: "Housing provider" }).click();
    await adminPage.getByRole("button", { name: "Create invitation" }).click();
    await expect(
      adminPage.getByText("Account invited. The invite email is queued for delivery."),
    ).toBeVisible();
  });

  await test.step("Until the invitee accepts, the admin sees an invitation and no user to manage", async () => {
    await adminPage.goto("/admin/users");
    await expect(
      adminPage
        .getByRole("table", { name: "Invitations" })
        .getByRole("row")
        .filter({ hasText: invitee.email })
        .getByText("Invited", { exact: true }),
    ).toBeVisible();
    // The account is managed, and made active, only from All users.
    const search = adminPage.getByRole("searchbox", { name: "Search users" });
    await waitForHydration(search);
    await search.fill(invitee.email);
    await expect(adminPage.getByText("No users match these filters.")).toBeVisible();
  });

  await test.step("The invitee opens the link in the email", async () => {
    await openEmail(inviteePage, { to: invitee.email, subject: /invited to/ });
    await inviteePage
      .getByRole("link", { name: "Create your password and activate your account" })
      .click();
    await expect(inviteePage.getByText("Step 1 of 2: Community agreement")).toBeVisible();
  });

  await test.step("The invitee accepts the community agreement and privacy notice", async () => {
    const agree = inviteePage.getByRole("checkbox", { name: /I have read and agree/ });
    await waitForHydration(agree);
    await agree.check();
    await inviteePage.getByRole("checkbox", { name: /I have read the privacy notice/ }).check();
    await inviteePage.getByRole("button", { name: "Agree and continue" }).click();
    await expect(inviteePage.getByText("Step 2 of 2: Account setup")).toBeVisible();
  });

  await test.step("The invitee sets a password and signs in with it", async () => {
    await saveNewPassword(inviteePage, invitee.password);
    await submitSignInForm(inviteePage, invitee);
    await expect(inviteePage.getByRole("button", { name: "Open account menu" })).toContainText(
      invitee.fullName,
    );
    // Partners get My Listings but not the admin links, so the invitation's role was applied.
    await expect(inviteePage.getByRole("link", { name: "My Listings" })).toBeVisible();
    await expect(inviteePage.getByRole("link", { name: "Users", exact: true })).toHaveCount(0);
  });

  await test.step("The admin sees that the invitation was accepted", async () => {
    await adminPage.goto("/admin/users");
    await expect(
      adminPage.getByRole("row").filter({ hasText: invitee.email }).getByText("Accepted"),
    ).toBeVisible();
  });
});
