import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ActionButton, TextLink } from "./Actions";
import { Notice, StatusBadge } from "./Feedback";
import { PageHeader, PageNav, Surface } from "./Layout";
import { ConfirmDialog, SidePanel } from "./Overlays";
import { storyLink } from "./examples";
import { CheckField } from "./Fields";

export default { title: "Layout" } satisfies Meta;

export const CardsAndNavigation: StoryObj = {
  render: (_, { globals }) => (
    <div className="grid gap-5">
      <PageHeader
        title="My listings"
        description="Review your drafts and published homes."
        action={
          <ActionButton asChild>
            <a {...storyLink("patterns--listing-form", globals)}>Add listing</a>
          </ActionButton>
        }
      />
      <PageNav
        label="Listings"
        links={[
          { ...storyLink("patterns--search", globals), label: "Browse listings" },
          {
            ...storyLink("layout--cards-and-navigation", globals),
            label: "My listings",
            current: true,
          },
        ]}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Surface>
          <StatusBadge tone="success">Published</StatusBadge>
          <h2>Maple Court Apartments</h2>
          <p>28 Maple Court, Kitchener</p>
          <TextLink {...storyLink("patterns--listing-cards", globals)}>View listing cards</TextLink>
        </Surface>
        <Surface>
          <StatusBadge tone="neutral">Draft</StatusBadge>
          <h2>Cedar Lane Suites</h2>
          <p>12 Cedar Lane, Waterloo</p>
          <TextLink {...storyLink("patterns--listing-form", globals)}>
            View the listing form
          </TextLink>
        </Surface>
      </div>
    </div>
  ),
};

function OverlayExamples() {
  const [archived, setArchived] = useState(false);
  const verb = archived ? "Restore" : "Archive";
  const [open, setOpen] = useState(false);
  const [covered, setCovered] = useState(false);
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Dialogs and sheets"
        description="Use a dialog for a decision and a sheet for a longer task. Press Escape to cancel and return to the opening button."
      />
      <Surface>
        <h2>Confirm an action</h2>
        <p>Archiving removes the example listing from search results.</p>
        <div>
          <ConfirmDialog
            trigger={
              <ActionButton tone={archived ? "outline" : "danger"}>{verb} listing</ActionButton>
            }
            title={`${verb} Maple Court Apartments?`}
            description={
              archived
                ? "Navigators will see this listing in search results again."
                : "Navigators will no longer see this listing. You can restore it later."
            }
            confirmLabel={`${verb} listing`}
            destructive={!archived}
            onConfirm={() => setArchived(!archived)}
          />
        </div>
        <p role="status">{archived ? "Archived" : "Published"}</p>
      </Surface>
      <Surface>
        <h2>Edit in a sheet</h2>
        <p role="status">{covered ? "Heating is included." : "Heating is paid separately."}</p>
        <div>
          <SidePanel
            open={open}
            onOpenChange={setOpen}
            title="Utilities"
            description="Choose what is included in the monthly rent."
            trigger={<ActionButton tone="outline">Edit utilities</ActionButton>}
          >
            <form
              className="space-y-5"
              onSubmit={(event) => {
                event.preventDefault();
                setCovered(new FormData(event.currentTarget).has("heating"));
                setOpen(false);
              }}
            >
              <CheckField label="Heating included" name="heating" defaultChecked={covered} />
              <ActionButton type="submit">Save changes</ActionButton>
            </form>
          </SidePanel>
        </div>
      </Surface>
      <Notice tone="info">These examples only change the current story.</Notice>
    </div>
  );
}

export const DialogsAndSheets: StoryObj = { render: () => <OverlayExamples /> };
