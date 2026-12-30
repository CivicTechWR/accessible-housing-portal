import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";

import { AccessibilitySection } from "./Accessibility";
import { SwitchField } from "./Fields";
import { Surface } from "./Layout";
import { apartments, ExampleListing, features, storyLink } from "./examples";

export default { title: "Overview" } satisfies Meta;

function GalleryExample({ globals }: { globals: Record<string, unknown> }) {
  const [listing] = apartments;
  const [selected, setSelected] = useState(listing.features);
  return (
    <>
      <h1 className="sr-only">Design system gallery</h1>
      <div className="grid gap-5 md:grid-cols-2">
        <ExampleListing gallery listing={{ ...listing, features: selected }} />
        <div className="grid gap-5">
          <a
            {...storyLink("foundations--typography", globals)}
            className="relative flex items-end justify-between gap-3 rounded-xl bg-primary p-5 text-primary-foreground hover:underline"
          >
            <HugeiconsIcon
              icon={ArrowUpRight01Icon}
              className="absolute right-5 top-5 size-5"
              aria-hidden
            />
            <div>
              <h2 className="text-lg">Lexend</h2>
              <div
                className="text-8xl leading-none font-semibold tracking-tighter lg:text-9xl"
                aria-hidden="true"
              >
                Aa
              </div>
            </div>
            <div className="pb-1 text-right">
              <p>Regular</p>
              <p className="font-medium">Medium</p>
              <p className="font-bold">Bold</p>
            </div>
          </a>
          <a
            className="grid rounded-xl hover:underline"
            {...storyLink("foundations--colour", globals)}
          >
            <Surface>
              <h2 className="flex items-center justify-between text-lg">
                Colour palette{" "}
                <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-5" aria-hidden />
              </h2>
              <div className="flex gap-2" aria-hidden="true">
                {[
                  "bg-primary",
                  "bg-signal",
                  "bg-foreground",
                  "bg-muted-foreground",
                  "bg-border",
                  "bg-background",
                ].map((colour) => (
                  <span
                    className={`h-12 flex-1 rounded-lg border border-foreground/5 ${colour}`}
                    key={colour}
                  />
                ))}
              </div>
            </Surface>
          </a>
          <AccessibilitySection>
            <p className="mb-2 text-sm text-muted-foreground">
              Toggle a feature to update the example listing.
            </p>
            <div className="divide-y">
              {features.map((feature) => (
                <SwitchField
                  key={feature}
                  label={feature}
                  checked={selected.includes(feature)}
                  onCheckedChange={(checked) =>
                    setSelected(
                      checked
                        ? [...selected, feature]
                        : selected.filter((name) => name !== feature),
                    )
                  }
                />
              ))}
            </div>
          </AccessibilitySection>
        </div>
      </div>
    </>
  );
}
export const Gallery: StoryObj = {
  render: (_, { globals }) => <GalleryExample globals={globals} />,
};
