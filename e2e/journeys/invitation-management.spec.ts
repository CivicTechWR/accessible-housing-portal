import { randomUUID } from "node:crypto";

import type { Page } from "@playwright/test";

import { expireInvitations } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import { openEmail, waitForHydration } from "./helpers.ts";

type Invitee = { email: string; fullName: string };

function newInvitee(): Invitee {
  const id = randomUUID();
  return { email: `journey-invitee-${id}@homehub.test`, fullName: `Invitee ${id.slice(0, 8)}` };
}

async function invite(admin: Page, invitee: Invitee) {
  await admin.goto("/admin/invite");
  const name = admin.getByLabel("Name", { exact: true });
  await waitForHydration(name);
  await name.fill(invitee.fullName);
  await admin.getByLabel("Email", { exact: true }).fill(invitee.email);
  await admin.getByRole("button", { name: "Create invitation" }).click();
  await expect(
    admin.getByText("Account invited. The invite email is queued for delivery."),
  ).toBeVisible();
}

type InvitationStatus = "Invited" | "Expired" | "Revoked";

/** The invitee's row in the Invitations table, by the invitation's status. */
function invitationRow(admin: Page, email: string, status: InvitationStatus) {
  return admin
    .getByRole("row")
    .filter({ hasText: email })
    .filter({ has: admin.getByText(status, { exact: true }) });
}

/** Picks an action from the "…" menu on the invitee's row, and returns the row. */
async function chooseInvitationAction(
  admin: Page,
  email: string,
  status: InvitationStatus,
  action: "Copy link" | "Send new invite" | "Revoke",
) {
  const row = invitationRow(admin, email, status);
  const menu = row.getByRole("button", { name: /^Actions for the invitation to / });
  await waitForHydration(menu);
  await menu.click();
  await admin.getByRole("menuitem", { name: action }).click();
  return row;
}

/** Copies the pending invitation's link from the users page and returns it. */
async function copyInvitationLink(admin: Page, email: string) {
  // Lets Copy link write to the clipboard and the test read it back.
  await admin.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await admin.goto("/admin/users");
  const row = await chooseInvitationAction(admin, email, "Invited", "Copy link");
  await expect(row.getByRole("status")).toHaveText("Link copied.");
  return admin.evaluate(() => navigator.clipboard.readText());
}

/** Opens the invitation email and returns the link in it. */
async function linkFromEmail(page: Page, email: string) {
  await openEmail(page, { to: email, subject: /invited to/ });
  const link = page.getByRole("link", { name: "Create your password and activate your account" });
  return (await link.getAttribute("href")) ?? "";
}

async function expectInvitationOpens(page: Page, link: string) {
  await page.goto(link);
  await expect(page.getByText("Step 1 of 2: Community agreement")).toBeVisible();
}

async function expectInvitationUnavailable(page: Page, link: string) {
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Invite unavailable" })).toBeVisible();
}

test("an admin copies an invitation link, then revokes it", async ({ openPageAs }) => {
  const admin = await openPageAs("admin");
  const inviteePage = await openPageAs("anonymous");
  const invitee = newInvitee();
  await invite(admin, invitee);
  let link = "";

  await test.step("The copied link opens the invitation", async () => {
    link = await copyInvitationLink(admin, invitee.email);
    await expectInvitationOpens(inviteePage, link);
  });

  await test.step("Once revoked, the link no longer works", async () => {
    await chooseInvitationAction(admin, invitee.email, "Invited", "Revoke");
    await expect(invitationRow(admin, invitee.email, "Revoked")).toBeVisible();
    await expectInvitationUnavailable(inviteePage, link);
  });
});

test("after an admin sends a new invitation, only the newest link works", async ({
  openPageAs,
}) => {
  const admin = await openPageAs("admin");
  const inviteePage = await openPageAs("anonymous");
  const invitee = newInvitee();
  await invite(admin, invitee);
  const firstLink = await linkFromEmail(inviteePage, invitee.email);

  await test.step("The admin sends a new invitation", async () => {
    await admin.goto("/admin/users");
    await chooseInvitationAction(admin, invitee.email, "Invited", "Send new invite");
    await expect(
      admin.getByText("New invitation queued. The previous link no longer works."),
    ).toBeVisible();
  });

  await test.step("The first link is unavailable and the new one works", async () => {
    await expectInvitationUnavailable(inviteePage, firstLink);
    await expectInvitationOpens(inviteePage, await copyInvitationLink(admin, invitee.email));
  });
});

test("an expired invitation link says so, and the admin sends a new one", async ({
  openPageAs,
}) => {
  const admin = await openPageAs("admin");
  const inviteePage = await openPageAs("anonymous");
  const invitee = newInvitee();
  await invite(admin, invitee);
  const emailedLink = await linkFromEmail(inviteePage, invitee.email);
  await expireInvitations(invitee.email);

  await test.step("The emailed link says the invitation is unavailable", async () => {
    await expectInvitationUnavailable(inviteePage, emailedLink);
  });

  await test.step("The admin sees it expired and sends a new one that works", async () => {
    await admin.goto("/admin/users");
    await chooseInvitationAction(admin, invitee.email, "Expired", "Send new invite");
    await expect(
      admin.getByText("New invitation queued. The previous link no longer works."),
    ).toBeVisible();
    await expectInvitationOpens(inviteePage, await copyInvitationLink(admin, invitee.email));
  });
});
