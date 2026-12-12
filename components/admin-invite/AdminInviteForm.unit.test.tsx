import { render, screen } from "@testing-library/react";
import { expect, it, jest } from "@jest/globals";

import { AdminInviteForm } from "@/components/admin-invite/AdminInviteForm";

jest.mock("@/app/admin/invite/actions", () => ({ sendAdminInviteAction: jest.fn() }));

// Radix measures the checkbox when it renders inside a form. jsdom has no ResizeObserver.
global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

it("mentions the welcome email only when the site sends one", () => {
  const { rerender } = render(<AdminInviteForm hasWelcomeEmail onResult={() => {}} />);

  expect(screen.getByRole("checkbox", { name: "Send onboarding emails" })).toBeChecked();
  expect(screen.getByText(/receives a welcome email/)).toBeInTheDocument();

  rerender(<AdminInviteForm hasWelcomeEmail={false} onResult={() => {}} />);

  // The checkbox stays, because it also decides whether the invitation is emailed.
  expect(screen.getByRole("checkbox", { name: "Send invitation email" })).toBeChecked();
  expect(screen.queryByText(/welcome email|onboarding/i)).not.toBeInTheDocument();
});
