import { expect, it, jest } from "@jest/globals";
import { render, screen, within } from "@testing-library/react";
import { ToggleField } from "./ToggleField";

it("identifies each Yes/No group by its own title and describes it with its help and public text", () => {
  const options = [
    { value: "yes", label: "Yes" },
    { value: "no", label: "No" },
  ];
  render(
    <>
      <ToggleField
        title="Step-free entrance"
        description="Check the main entrance."
        publicText="There are no steps at the front door."
        options={options}
        value="yes"
        onValueChange={jest.fn()}
      />
      <ToggleField title="Elevator" options={options} value="no" onValueChange={jest.fn()} />
    </>,
  );

  const entrance = screen.getByRole("group", { name: "Step-free entrance" });
  const elevator = screen.getByRole("group", { name: "Elevator" });
  expect(entrance).toHaveAccessibleDescription(
    "Check the main entrance. There are no steps at the front door.",
  );
  expect(elevator).not.toHaveAttribute("aria-describedby");
  expect(within(entrance).getByRole("radio", { name: "Yes" })).toBeChecked();
  expect(within(elevator).getByRole("radio", { name: "Yes" })).not.toBeChecked();
});
