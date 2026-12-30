import { expect, it } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react";

import { AccessibilityChips } from "./Accessibility";

it("lets a reader check every feature without opening the listing", () => {
  render(<AccessibilityChips features={["Elevator", "Visual fire alarm", "Braille signage"]} />);

  expect(screen.getByText("Elevator")).toBeVisible();
  expect(screen.getByText("Braille signage")).not.toBeVisible();

  fireEvent.click(screen.getByText("+2 more"));
  expect(screen.getByText("Visual fire alarm")).toBeVisible();
  expect(screen.getByText("Braille signage")).toBeVisible();

  fireEvent.click(screen.getByText("Show less"));
  expect(screen.getByText("Braille signage")).not.toBeVisible();
});
