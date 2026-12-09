/**
 * @jest-environment node
 */
import { describe, expect, it, jest } from "@jest/globals";

import { buildWelcomeEmail } from "@/lib/auth/welcome-email-template";
import { communityAgreement } from "@/sites/community-agreement";
import { siteConfig } from "@/sites/config";
import type { Site, WelcomeLetter } from "@/sites/site";

const platformUrl = "https://housing.example.org/invite?token=one-time";
const agreementUrl = "https://housing.example.org/community-agreement";
const signInUrl = "https://housing.example.org/sign-in";
const htmlOpening =
  '<div style="max-width:640px;font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#222">';

describe("buildWelcomeEmail", () => {
  it("adds only the greeting, the agreement link and the sign-in link to a letter", () => {
    const letter: WelcomeLetter = {
      subject: "Welcome",
      body: [{ type: "paragraph", text: ["Glad you are here."] }],
      signOff: ["See you soon,", "The team"],
    };

    const email = buildWelcomeEmail({ fullName: "Avery", letter, platformUrl });

    expect(email.subject).toBe("Welcome");
    expect(email.text).toBe(
      [
        "Hi Avery,",
        "Glad you are here.",
        `${communityAgreement.title}: ${agreementUrl}`,
        `Ready to get started? After activating your account, log in here: ${signInUrl}`,
        "See you soon,\nThe team",
      ].join("\n\n"),
    );
    expect(email.html).toBe(
      [
        htmlOpening,
        "<p>Hi Avery,</p>",
        "<p>Glad you are here.</p>",
        `<p><a href="${agreementUrl}">${communityAgreement.title.replaceAll("&", "&amp;")}</a></p>`,
        `<p>Ready to get started? After activating your account, <a href="${signInUrl}">log in to ${siteConfig.name}</a>.</p>`,
        "<p>See you soon,<br>The team</p>",
        "</div>",
      ].join("\n"),
    );
  });

  it("renders every kind of block as plain text and as escaped HTML", () => {
    const letter: WelcomeLetter = {
      subject: "Welcome",
      body: [
        { type: "heading", text: "Who & why" },
        {
          type: "paragraph",
          text: [
            { strong: "Read this <first>." },
            " Run by ",
            { text: "A & B", href: "https://ab.example/?x=1&y=2" },
            ".",
          ],
          action: { label: "Book", linkText: "Book a call.", href: "https://call.example/" },
        },
        { type: "list", items: [{ title: "Fast", body: 'It\'s "quick"' }] },
        {
          type: "action",
          action: { label: "Feedback", linkText: "Tell us.", href: "https://form.example/" },
        },
      ],
      signOff: ["Bye,"],
    };

    const email = buildWelcomeEmail({ fullName: "<b>Avery</b>", letter, platformUrl });

    expect(email.text.split("\n\n").slice(0, 7)).toEqual([
      "Hi <b>Avery</b>,",
      "Who & why",
      "Read this <first>. Run by A & B.",
      "Book: https://call.example/",
      '- Fast: It\'s "quick"',
      "Feedback: https://form.example/",
      `${communityAgreement.title}: ${agreementUrl}`,
    ]);
    expect(email.html.split("\n").slice(1, 6)).toEqual([
      "<p>Hi &lt;b&gt;Avery&lt;/b&gt;,</p>",
      "<h2>Who &amp; why</h2>",
      '<p><strong>Read this &lt;first&gt;.</strong> Run by <a href="https://ab.example/?x=1&amp;y=2">A &amp; B</a>. <a href="https://call.example/">Book a call.</a></p>',
      "<ul><li><strong>Fast:</strong> It&#39;s &quot;quick&quot;</li></ul>",
      '<p><a href="https://form.example/"><strong>Tell us.</strong></a></p>',
    ]);
  });
});

describe("findWelcomeLetter", () => {
  it("returns the site's letter for a role and none for an admin", () => {
    const letters: NonNullable<Site["welcomeEmail"]> = {
      user: { subject: "For people searching", body: [], signOff: [] },
      partner: { subject: "For people listing", body: [], signOff: [] },
    };
    jest.isolateModules(() => {
      jest.doMock("@/sites/welcome-email", () => ({ welcomeEmailContent: letters }));
      const template = jest.requireActual<typeof import("@/lib/auth/welcome-email-template")>(
        "@/lib/auth/welcome-email-template",
      );

      expect(template.findWelcomeLetter("user")).toBe(letters.user);
      expect(template.findWelcomeLetter("partner")).toBe(letters.partner);
      expect(template.findWelcomeLetter("admin")).toBeNull();
    });
  });

  it("returns no letter for any role when the site has no welcome email", () => {
    jest.isolateModules(() => {
      jest.doMock("@/sites/welcome-email", () => ({ welcomeEmailContent: null }));
      const template = jest.requireActual<typeof import("@/lib/auth/welcome-email-template")>(
        "@/lib/auth/welcome-email-template",
      );

      expect(template.findWelcomeLetter("user")).toBeNull();
      expect(template.findWelcomeLetter("partner")).toBeNull();
      expect(template.findWelcomeLetter("admin")).toBeNull();
    });
  });
});
