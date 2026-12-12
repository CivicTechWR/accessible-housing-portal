import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, jest } from "@jest/globals";

import { AccountActivationFlow } from "@/components/auth/AccountActivationFlow";
import { AcceptInviteForm } from "@/components/auth/AcceptInviteForm";
import { authClient } from "@/lib/auth-client";
import { communityAgreement } from "@/sites/community-agreement";

jest.mock("@/lib/auth-client", () => ({
  authClient: {
    resetPassword: jest.fn(),
  },
}));

const agreementVersions = {
  community_agreement: "2026-01-02",
  privacy_notice: "2026-03-04",
} as const;

beforeEach(() => {
  jest.clearAllMocks();
});

it("requires both acknowledgements, then sends the accepted versions with the password", async () => {
  jest
    .mocked(authClient.resetPassword)
    .mockResolvedValueOnce({ data: { status: true }, error: null });
  render(
    <AccountActivationFlow
      token="invite-token"
      email="person@example.com"
      agreementVersions={agreementVersions}
    />,
  );

  expect(screen.getByText("Step 1 of 2: Community agreement")).toBeVisible();
  expect(screen.getByRole("heading", { name: communityAgreement.title })).toBeVisible();
  expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();

  const privacyNoticeLinks = screen.getAllByRole("link", { name: /privacy notice/i });
  expect(privacyNoticeLinks.length).toBeGreaterThan(0);
  for (const link of privacyNoticeLinks) {
    expect(link).toHaveAttribute("href", "/privacy-notice");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  }

  const continueButton = screen.getByRole("button", { name: "Agree and continue" });
  const agreementCheckbox = screen.getByRole("checkbox", {
    name: `I have read and agree to the ${communityAgreement.title}.`,
  });
  // jsdom puts a space between the link and the full stop that browsers do not.
  const privacyCheckbox = screen.getByRole("checkbox", {
    name: /^I have read the privacy notice ?\.$/,
  });

  // Continuing with a box unticked explains what's missing, stays on the agreement, and moves
  // focus to the first unticked box.
  fireEvent.click(continueButton);
  expect(screen.getByRole("alert")).toHaveTextContent("Tick both boxes before continuing.");
  expect(agreementCheckbox).toHaveFocus();
  expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();

  // Opening the notice must not count as acknowledging it.
  fireEvent.click(screen.getByRole("link", { name: "privacy notice" }));
  expect(privacyCheckbox).not.toBeChecked();

  fireEvent.click(agreementCheckbox);
  fireEvent.click(continueButton);
  expect(screen.getByRole("alert")).toBeVisible();
  expect(privacyCheckbox).toHaveFocus();
  expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();

  fireEvent.click(privacyCheckbox);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  fireEvent.click(continueButton);

  expect(screen.getByText("Step 2 of 2: Account setup")).toBeVisible();
  expect(screen.queryByText("Step 1 of 2: Community agreement")).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Activate your account" })).toBeVisible();
  expect(screen.getByLabelText("New password")).toBeVisible();
  expect(screen.queryByText(communityAgreement.title)).not.toBeInTheDocument();
  expect(authClient.resetPassword).not.toHaveBeenCalled();

  fireEvent.change(screen.getByLabelText("New password"), {
    target: { value: "Activation-password" },
  });
  fireEvent.change(screen.getByLabelText("Confirm password"), {
    target: { value: "Activation-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save password" }));
  await waitFor(() =>
    expect(authClient.resetPassword).toHaveBeenCalledWith(
      { token: "invite-token", newPassword: "Activation-password" },
      { body: { agreementVersions } },
    ),
  );
  expect(await screen.findByText("Password saved")).toBeVisible();
});

it("keeps password reset independent from the account activation steps", () => {
  render(<AcceptInviteForm token="reset-token" />);

  expect(screen.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  expect(screen.queryByText(communityAgreement.title)).not.toBeInTheDocument();
});
