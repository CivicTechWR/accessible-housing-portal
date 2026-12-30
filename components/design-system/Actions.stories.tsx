import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { ActionButton, ActionMenu, TextLink } from "./Actions";
import { PageHeader, Surface } from "./Layout";
import { PhotoExample, storyLink } from "./examples";

export default { title: "Actions" } satisfies Meta;

function ButtonExamples({ globals }: { globals: Record<string, unknown> }) {
  const [selection, setSelection] = useState("Choose a button to see when to use it.");
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Buttons and links"
        description="Use a verb for a task. Name the destination when a link takes someone elsewhere."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Surface>
          <h2 className="text-lg">Primary</h2>
          <ActionButton
            onClick={() => setSelection("Give the main task on the page the strongest emphasis.")}
          >
            View listing <HugeiconsIcon icon={ArrowRight02Icon} aria-hidden />
          </ActionButton>
        </Surface>
        <Surface>
          <h2 className="text-lg">Outline</h2>
          <ActionButton
            tone="outline"
            onClick={() =>
              setSelection("Use an outline for an alternative, such as cancelling an edit.")
            }
          >
            Cancel
          </ActionButton>
        </Surface>
        <Surface>
          <h2 className="text-lg">Tinted</h2>
          <ActionButton
            tone="tinted"
            onClick={() =>
              setSelection("Use a tinted action in a row when the page has a primary action.")
            }
          >
            Edit listing
          </ActionButton>
        </Surface>
        <Surface className="bg-primary text-primary-foreground">
          <h2 className="text-lg">Inverse</h2>
          <ActionButton
            tone="inverse"
            onClick={() => setSelection("Use an inverse button against a blue background.")}
          >
            Sign in
          </ActionButton>
        </Surface>
        <Surface>
          <h2 className="text-lg">Destructive</h2>
          <ActionButton
            tone="danger"
            onClick={() =>
              setSelection("Name what will be deleted and ask for confirmation before deleting it.")
            }
          >
            Delete draft
          </ActionButton>
        </Surface>
        <Surface>
          <h2 className="text-lg">Disabled</h2>
          <ActionButton disabled aria-describedby="reason">
            Publish
          </ActionButton>
          <p className="text-sm text-muted-foreground" id="reason">
            Add a monthly rent to publish.
          </p>
        </Surface>
      </div>
      <p role="status" className="rounded-lg bg-accent p-4 text-primary-text">
        {selection}
      </p>
      <p>
        Review the <TextLink {...storyLink("foundations--colour", globals)}>colour pairs</TextLink>{" "}
        for light and dark backgrounds.
      </p>
    </div>
  );
}

export const ButtonsAndLinks: StoryObj = {
  render: (_, { globals }) => <ButtonExamples globals={globals} />,
};

function MenuExample() {
  const [published, setPublished] = useState(true);
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Icon buttons and menus"
        description="Keep common actions visible. Put less frequent actions in a menu named for the item it affects."
      />
      <div className="grid items-start gap-5 md:grid-cols-2">
        <Surface className="p-0 sm:p-0">
          <PhotoExample />
          <p className="px-4 pb-4 text-sm text-muted-foreground">
            Photo controls have a 44 px target and an accessible name.
          </p>
        </Surface>
        <Surface>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg">Maple Court Apartments</h2>
            <ActionMenu
              label="Actions for Maple Court Apartments"
              actions={[
                {
                  label: published ? "Archive listing" : "Restore listing",
                  onSelect: () => setPublished(!published),
                },
                { label: "Duplicate listing", disabled: copied, onSelect: () => setCopied(true) },
              ]}
            />
          </div>
          <p role="status">
            {published ? "Published" : "Archived"}
            {copied && " · Draft copy created"}
          </p>
          <p className="text-sm text-muted-foreground">
            Use the arrow keys to move through the menu and Escape to close it.
          </p>
        </Surface>
      </div>
    </div>
  );
}

export const IconsAndMenus: StoryObj = { render: () => <MenuExample /> };
