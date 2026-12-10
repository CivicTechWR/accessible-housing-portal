import type { UserRole } from "@/db/schema";
import { communityAgreement } from "@/sites/community-agreement";
import { siteConfig } from "@/sites/config";
import type { EmailAction, EmailText, WelcomeBlock, WelcomeLetter } from "@/sites/site";
import { welcomeEmailContent } from "@/sites/welcome-email";

/** The site's letter for a role, or `null` when people with that role get no welcome email. */
export function findWelcomeLetter(role: UserRole): WelcomeLetter | null {
  if (role === "admin" || !welcomeEmailContent) return null;
  return welcomeEmailContent[role];
}

export function buildWelcomeEmail(params: {
  fullName: string;
  letter: WelcomeLetter;
  platformUrl: string;
}) {
  const platformUrl = new URL(params.platformUrl);
  if (platformUrl.protocol !== "http:" && platformUrl.protocol !== "https:") {
    throw new Error("Platform URL must use http or https.");
  }

  const signInUrl = new URL("/sign-in", platformUrl.origin).toString();
  const agreementUrl = new URL("/community-agreement", platformUrl.origin).toString();
  const { letter } = params;

  return {
    subject: letter.subject,
    text: [
      `Hi ${params.fullName},`,
      ...letter.body.flatMap(blockToText),
      `${communityAgreement.title}: ${agreementUrl}`,
      `Ready to get started? After activating your account, log in here: ${signInUrl}`,
      letter.signOff.join("\n"),
    ].join("\n\n"),
    html: [
      `<div style="max-width:640px;font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#222">`,
      `<p>Hi ${escapeHtml(params.fullName)},</p>`,
      ...letter.body.map(blockToHtml),
      `<p>${linkHtml(agreementUrl, escapeHtml(communityAgreement.title))}</p>`,
      `<p>Ready to get started? After activating your account, ${linkHtml(signInUrl, `log in to ${escapeHtml(siteConfig.name)}`)}.</p>`,
      `<p>${letter.signOff.map(escapeHtml).join("<br>")}</p>`,
      `</div>`,
    ].join("\n"),
  };
}

/** Returns the plain-text paragraphs for one block. */
function blockToText(block: WelcomeBlock): string[] {
  switch (block.type) {
    case "heading":
      return [block.text];
    case "paragraph": {
      const paragraph = block.text
        .map((part) =>
          typeof part === "string" ? part : "strong" in part ? part.strong : part.text,
        )
        .join("");
      return block.action ? [paragraph, actionToText(block.action)] : [paragraph];
    }
    case "list":
      return [block.items.map((item) => `- ${item.title}: ${item.body}`).join("\n")];
    case "action":
      return [actionToText(block.action)];
  }
}

function blockToHtml(block: WelcomeBlock): string {
  switch (block.type) {
    case "heading":
      return `<h2>${escapeHtml(block.text)}</h2>`;
    case "paragraph": {
      const action = block.action
        ? ` ${linkHtml(block.action.href, escapeHtml(block.action.linkText))}`
        : "";
      return `<p>${textToHtml(block.text)}${action}</p>`;
    }
    case "list":
      return `<ul>${block.items.map((item) => `<li><strong>${escapeHtml(item.title)}:</strong> ${escapeHtml(item.body)}</li>`).join("")}</ul>`;
    case "action":
      return `<p>${linkHtml(block.action.href, `<strong>${escapeHtml(block.action.linkText)}</strong>`)}</p>`;
  }
}

function actionToText(action: EmailAction) {
  return `${action.label}: ${action.href}`;
}

function textToHtml(text: EmailText) {
  return text
    .map((part) => {
      if (typeof part === "string") return escapeHtml(part);
      if ("strong" in part) return `<strong>${escapeHtml(part.strong)}</strong>`;
      return linkHtml(part.href, escapeHtml(part.text));
    })
    .join("");
}

/** `content` is HTML, so the caller escapes any text in it. */
function linkHtml(href: string, content: string) {
  return `<a href="${escapeHtml(href)}">${content}</a>`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
