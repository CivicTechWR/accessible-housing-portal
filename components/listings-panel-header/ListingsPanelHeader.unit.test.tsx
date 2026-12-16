import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "@jest/globals";
import { ListingsPanelHeader } from "./ListingsPanelHeader";

const props = {
  sortOptionProps: { sortOptions: [], onChange: () => {} },
};

afterEach(cleanup);

describe("ListingsPanelHeader", () => {
  it("counts every match, and says how many are shown when loading stopped short", () => {
    const { rerender } = render(
      <ListingsPanelHeader {...props} shown={100} total={812} isPartial={false} />,
    );
    screen.getByText("812 listings found");

    rerender(<ListingsPanelHeader {...props} shown={500} total={812} isPartial />);
    screen.getByText("Showing 500 of 812 listings");
  });

  it("announces the count in a live region, and only once loading has finished", () => {
    const { rerender } = render(
      <ListingsPanelHeader {...props} shown={6} total={6} isPartial={false} isLoading />,
    );
    screen.getByText("Updating listings...");
    expect(screen.getByRole("status").textContent).toBe("");

    rerender(<ListingsPanelHeader {...props} shown={1} total={1} isPartial={false} />);
    expect(screen.getByRole("status").textContent).toBe("1 listing found");
    expect(screen.queryByText("Updating listings...")).toBeNull();
  });
});
