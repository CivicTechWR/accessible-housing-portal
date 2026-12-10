import type { Page } from "@playwright/test";

import { createAccount } from "../accounts.ts";
import { expect, test } from "../fixtures.ts";
import {
  isSignInReturningToManageAccount,
  manageAccountSection,
  signInToManageAccount,
  waitForHydration,
} from "./helpers.ts";

test("a user signs out another device, then all other devices", async ({ openPageAs }) => {
  const account = await createAccount("searcher");
  const signInOnNewDevice = async () => {
    const device = await openPageAs("anonymous");
    await signInToManageAccount(device, account);
    return device;
  };
  const expectSignedOut = async (device: Page) => {
    await device.reload();
    await expect(device).toHaveURL(isSignInReturningToManageAccount);
  };

  const laptop = await signInOnNewDevice();
  const devices = manageAccountSection(laptop, "Signed-in devices");

  await test.step("The laptop signs out the phone", async () => {
    const phone = await signInOnNewDevice();
    const showSessions = devices.getByRole("button", { name: "Show sessions" });
    await waitForHydration(showSessions);
    await showSessions.click();
    await expect(devices.getByRole("listitem")).toHaveCount(2);
    await expect(devices.getByRole("listitem").filter({ hasText: "Current session" })).toHaveCount(
      1,
    );

    await devices.getByRole("button", { name: "Sign out device" }).click();
    await expect(devices.getByRole("listitem")).toHaveCount(1);
    await expectSignedOut(phone);
  });

  await test.step("The laptop signs out every other device and stays signed in", async () => {
    const phone = await signInOnNewDevice();
    const tablet = await signInOnNewDevice();
    await devices.getByRole("button", { name: "Sign out all other devices" }).click();
    await expect(laptop.getByText("Other sessions have been signed out.")).toBeVisible();

    await expectSignedOut(phone);
    await expectSignedOut(tablet);
    await laptop.reload();
    await expect(laptop).toHaveURL("/manage-account");
  });
});
