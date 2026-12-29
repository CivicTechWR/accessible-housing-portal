import { render, screen } from "@testing-library/react";
import { describe, expect, it, jest } from "@jest/globals";

import { repositoryUrl, softwareBuilder } from "@/lib/software";
import { siteConfig } from "@/sites/config";

import { SiteFooter } from "./SiteFooter";

// Jest cannot load static `.webp` imports handled by Next's image loader.
jest.mock("./civic-tech-wr-logo.webp", () => ({
  __esModule: true,
  default: { src: "/civic-tech-wr-logo.webp", width: 1000, height: 1000 },
}));

describe("SiteFooter", () => {
  it("credits Redfin for Walk Score data with the provider's attribution link", () => {
    render(<SiteFooter />);

    const attribution = screen.getByRole("link", { name: "Walk Score® by Redfin" });
    expect(attribution).toHaveAttribute("href", "https://www.redfin.com/how-walk-score-works");
  });

  it("shows the site summary and site map without a separate Civic Tech WR link column", () => {
    render(<SiteFooter />);

    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      siteConfig.name,
      "Site Map",
    ]);
    expect(screen.getByText(siteConfig.description)).toBeVisible();
  });

  it("names the operator and credits the software in the bottom bar", () => {
    render(<SiteFooter />);

    expect(screen.getByRole("link", { name: siteConfig.operator.name })).toHaveAttribute(
      "href",
      siteConfig.operator.url,
    );
    expect(screen.getByText(/runs on Accessible Housing Portal/)).toBeVisible();
    expect(screen.getByRole("link", { name: softwareBuilder.name })).toHaveAttribute(
      "href",
      softwareBuilder.url,
    );
    expect(screen.getByRole("link", { name: "Source code on GitHub" })).toHaveAttribute(
      "href",
      repositoryUrl,
    );
  });
});
