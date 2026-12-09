import { communityAgreement } from "../sites/community-agreement.ts";
import { siteConfig } from "../sites/config.ts";
import { expect, test } from "./fixtures.ts";

// Pages set only their own title. The title template in app/layout.tsx adds the site name.
test("a page title ends with the site name", async ({ page }) => {
  await page.goto("/community-agreement");
  await expect(page).toHaveTitle(`${communityAgreement.title} | ${siteConfig.name}`);
});
