import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { ActionButton } from "./Actions";
import { LoadingState, Notice, PageMessage, StatusBadge } from "./Feedback";
import { PageHeader, Surface } from "./Layout";
import { ExampleListing, apartments } from "./examples";

export default { title: "Feedback" } satisfies Meta;

export const StatusAndAlerts: StoryObj = {
  render: () => (
    <div className="grid gap-5">
      <PageHeader
        title="Status and alerts"
        description="Use short labels for persistent states. Explain the next step in a message when someone needs to act."
      />
      <Surface className="flex-row flex-wrap items-center gap-3">
        <StatusBadge tone="success">Published</StatusBadge>
        <StatusBadge tone="neutral">Draft</StatusBadge>
        <StatusBadge tone="warning">Unpublished changes</StatusBadge>
        <StatusBadge tone="info">Invited</StatusBadge>
        <StatusBadge tone="error">Expired</StatusBadge>
      </Surface>
      <Notice tone="success">
        <strong>Draft saved.</strong> Only you can see this listing.
      </Notice>
      <Notice tone="info">
        Applications open May 1. Apply directly with the housing provider.
      </Notice>
      <Notice tone="warning">
        <strong>Unpublished changes.</strong> Navigators still see the previous version.
      </Notice>
      <Notice tone="error">
        <strong>Photo upload failed.</strong> Choose a smaller image and try again.
      </Notice>
    </div>
  ),
};

function ResultStates() {
  const loaded = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState("Loading");
  function showResults() {
    setState("Loaded");
    loaded.current?.focus();
  }
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Result states"
        description="Show what is loading, explain why a result is missing and give people a way forward."
      />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Example state">
        {["Loading", "Empty", "Error", "Not found", "Loaded"].map((value) => (
          <ActionButton
            ref={value === "Loaded" ? loaded : undefined}
            key={value}
            tone={state === value ? "primary" : "outline"}
            aria-pressed={state === value}
            onClick={() => setState(value)}
          >
            {value}
          </ActionButton>
        ))}
      </div>
      {state === "Loading" && (
        <Surface>
          <LoadingState label="Loading listings" />
        </Surface>
      )}
      {state === "Empty" && (
        <PageMessage
          title="No matching listings"
          action={
            <ActionButton tone="outline" onClick={showResults}>
              Clear filters
            </ActionButton>
          }
        >
          Try a different city or remove a filter.
        </PageMessage>
      )}
      {state === "Error" && (
        <PageMessage
          title="Listings could not load"
          error
          action={<ActionButton onClick={showResults}>Try again</ActionButton>}
        >
          Check your connection and try again.
        </PageMessage>
      )}
      {state === "Not found" && (
        <PageMessage
          title="Listing not found"
          action={<ActionButton onClick={showResults}>Browse listings</ActionButton>}
        >
          The listing may no longer be available.
        </PageMessage>
      )}
      {state === "Loaded" && (
        <div className="max-w-md">
          <ExampleListing listing={apartments[0]} />
        </div>
      )}
    </div>
  );
}

export const Results: StoryObj = {
  name: "Loading, empty and error",
  render: () => <ResultStates />,
};
