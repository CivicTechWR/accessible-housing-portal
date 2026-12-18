import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "@jest/globals";
import { ToggleField } from "./ToggleField";

const yesNoOptions = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

describe("ToggleField", () => {
  it("names the toggle group after the field title", () => {
    render(
      <ToggleField
        title="Pets allowed?"
        options={yesNoOptions}
        value="yes"
        onValueChange={() => undefined}
      />,
    );

    const group = screen.getByRole("group", { name: "Pets allowed?" });

    expect(within(group).getByRole("radio", { name: "Yes" })).toBeInTheDocument();
    expect(within(group).getByRole("radio", { name: "No" })).toBeInTheDocument();
  });

  it("describes the toggle group with the description and public text", () => {
    render(
      <ToggleField
        title="Pets allowed?"
        description="Choose whether pets may live in the home."
        publicText="Pets are welcome in this home."
        options={yesNoOptions}
        value="yes"
        onValueChange={() => undefined}
      />,
    );

    const group = screen.getByRole("group", { name: "Pets allowed?" });

    expect(group).toHaveAccessibleDescription(
      /Choose whether pets may live in the home\./,
    );
    expect(group).toHaveAccessibleDescription(/Pets are welcome in this home\./);
  });

  it("gives each titled field its own label id", () => {
    render(
      <>
        <ToggleField
          title="Pets allowed?"
          options={yesNoOptions}
          value="yes"
          onValueChange={() => undefined}
        />
        <ToggleField
          title="Pets allowed?"
          options={yesNoOptions}
          value="no"
          onValueChange={() => undefined}
        />
      </>,
    );

    const groups = screen.getAllByRole("group", { name: "Pets allowed?" });

    expect(groups).toHaveLength(2);
    expect(groups[0]?.getAttribute("aria-labelledby")).toBeTruthy();
    expect(groups[0]?.getAttribute("aria-labelledby")).not.toBe(
      groups[1]?.getAttribute("aria-labelledby"),
    );
  });

  it("leaves the toggle group unnamed and undescribed without a title", () => {
    render(
      <ToggleField
        description="Choose whether pets may live in the home."
        publicText="Pets are welcome in this home."
        options={yesNoOptions}
        value="yes"
        onValueChange={() => undefined}
      />,
    );

    for (const group of screen.getAllByRole("group")) {
      expect(group).not.toHaveAttribute("aria-labelledby");
      expect(group).not.toHaveAttribute("aria-describedby");
    }
    expect(screen.getByRole("radio", { name: "Yes" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "No" })).toBeInTheDocument();
  });
});
