import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "@jest/globals";

import { siteConfig } from "@/sites/config";

import { ListingApplyButton } from "./ListingApplyButton";

describe("ListingApplyButton", () => {
  it("shows the application URL and returns focus to Apply on Cancel", async () => {
    render(<ListingApplyButton applicationUrl="https://example.org/apply" />);

    const apply = screen.getByRole("button", { name: "Apply" });
    fireEvent.click(apply);

    screen.getByText(`Leaving ${siteConfig.name}`);
    screen.getByText("You're now leaving the site. This will take you to:");
    screen.getByText("https://example.org/apply");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText(`Leaving ${siteConfig.name}`)).toBeNull();
    await waitFor(() => expect(apply).toHaveFocus());
  });

  it("returns focus to Apply when Escape closes the dialog", async () => {
    render(<ListingApplyButton applicationUrl="https://example.org/apply" />);

    const apply = screen.getByRole("button", { name: "Apply" });
    apply.focus();
    fireEvent.click(apply);

    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel).toHaveFocus();
    fireEvent.keyDown(cancel, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await waitFor(() => expect(apply).toHaveFocus());
  });

  it("navigates to the application URL when the user confirms", () => {
    const originalUrl = window.location.href;
    const applicationUrl = new URL("#application", originalUrl).toString();

    render(<ListingApplyButton applicationUrl={applicationUrl} />);

    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(window.location.href).toBe(applicationUrl);
    window.history.replaceState(null, "", originalUrl);
  });
});
