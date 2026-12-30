import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActionButton, ActionMenu } from "./Actions";
import { Notice, PageMessage, StatusBadge } from "./Feedback";
import { CheckField, SelectField, TextField } from "./Fields";
import { FormSection, PageHeader, Surface } from "./Layout";
import { ListingTable, SearchControls } from "./Listings";
import { apartments, ExampleListing, features } from "./examples";

export default { title: "Patterns" } satisfies Meta;

export const ListingCards: StoryObj = {
  render: () => (
    <div className="grid gap-5">
      <PageHeader
        title="Listing cards"
        description="Expand the features on either card or open the full example. The two listings are fictional."
      />
      <div className="grid gap-5 md:grid-cols-2">
        {apartments.map((listing) => (
          <ExampleListing key={listing.name} listing={listing} />
        ))}
      </div>
    </div>
  ),
};

function SearchExample() {
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const matches = apartments.filter(
    (listing) =>
      (listing.name + " " + listing.location).toLowerCase().includes(query.trim().toLowerCase()) &&
      selected.every((feature) => listing.features.includes(feature)),
  );
  const reset = () => {
    setQuery("");
    setSelected([]);
    searchRef.current?.focus();
  };
  return (
    <div className="grid gap-5">
      <PageHeader
        title="Browse listings"
        description="Try Waterloo, or select a feature to narrow these two sample results."
      />
      <SearchControls
        inputRef={searchRef}
        query={query}
        onQueryChange={setQuery}
        accessibilityCount={selected.length}
      >
        {features.map((feature) => (
          <CheckField
            label={feature}
            key={feature}
            checked={selected.includes(feature)}
            onCheckedChange={(checked) =>
              setSelected(
                checked ? [...selected, feature] : selected.filter((value) => value !== feature),
              )
            }
          />
        ))}
      </SearchControls>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg font-bold" role="status">
          {matches.length} {matches.length === 1 ? "listing" : "listings"}
        </p>
        {matches.length > 0 && (query || selected.length > 0) && (
          <ActionButton tone="tinted" onClick={reset}>
            Clear filters
          </ActionButton>
        )}
      </div>
      {matches.length ? (
        <div className="grid gap-5 md:grid-cols-2">
          {matches.map((listing) => (
            <ExampleListing key={listing.name} listing={listing} />
          ))}
        </div>
      ) : (
        <PageMessage
          title="No matching listings"
          action={<ActionButton onClick={reset}>Clear search and filters</ActionButton>}
        >
          Try another location or remove a feature.
        </PageMessage>
      )}
    </div>
  );
}
export const Search: StoryObj = { render: () => <SearchExample /> };

function FormExample() {
  const rentRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  return (
    <div className="grid max-w-2xl gap-5">
      <PageHeader
        title="Listing details"
        description="Try leaving the rent blank to check how the form explains a missing value."
      />
      <Surface>
        <form
          className="grid gap-6"
          noValidate
          onChange={() => setMessage("")}
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const values = new FormData(form);
            const rent = String(values.get("rent")).trim();
            if (!/^\d+$/.test(rent) || Number(rent) < 1 || !Number.isSafeInteger(Number(rent))) {
              setError("Enter the monthly rent in whole dollars, for example 1450.");
              rentRef.current?.focus();
              return;
            }
            setError("");
            setMessage(
              `Example rent is $${Number(rent).toLocaleString("en-CA")} per month for ${values.get("bedrooms")}. Nothing was saved.`,
            );
          }}
        >
          <FormSection title="Rental details">
            <TextField
              label="Building name"
              name="building"
              defaultValue="Maple Court Apartments"
              hint="Optional. Use the name tenants know."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Monthly rent in dollars"
                ref={rentRef}
                name="rent"
                inputMode="numeric"
                hint="Enter whole dollars."
                error={error}
                onChange={() => setError("")}
                required
              />
              <SelectField label="Bedrooms" name="bedrooms" defaultValue="1 bedroom">
                <option>1 bedroom</option>
                <option>2 bedrooms</option>
                <option>3 bedrooms</option>
              </SelectField>
            </div>
          </FormSection>
          <FormSection title="Utilities" description="Which utilities does the rent cover?">
            <div className="grid sm:grid-cols-3">
              {["Heat", "Water", "Electricity"].map((utility) => (
                <CheckField key={utility} label={utility} name={utility} />
              ))}
            </div>
          </FormSection>
          <div>
            <ActionButton type="submit">Check listing</ActionButton>
          </div>
          {message && <Notice tone="success">{message}</Notice>}
        </form>
      </Surface>
    </div>
  );
}
export const ListingForm: StoryObj = {
  name: "Form sections and validation",
  render: () => <FormExample />,
};

function TableExample() {
  const [archived, setArchived] = useState<string[]>([]);
  const [lastAction, setLastAction] = useState("");
  const rows = apartments.map(({ name, location }) => {
    const isArchived = archived.includes(name);
    return {
      id: name,
      name,
      status: isArchived ? (
        <StatusBadge tone="neutral">Archived</StatusBadge>
      ) : (
        <StatusBadge tone="success">Published</StatusBadge>
      ),
      action: (
        <ActionMenu
          label={`Actions for ${name}`}
          actions={[
            { label: "Show address", onSelect: () => setLastAction(`${name} is at ${location}.`) },
            {
              label: isArchived ? "Restore listing" : "Archive listing",
              onSelect: () => {
                setArchived(
                  isArchived ? archived.filter((id) => id !== name) : [...archived, name],
                );
                setLastAction(`${name} ${isArchived ? "restored" : "archived"}.`);
              },
            },
          ]}
        />
      ),
    };
  });
  return (
    <div className="grid gap-5">
      <PageHeader
        title="My listings"
        description="Open a row's actions to see its address or change its status in this example."
      />
      <ListingTable caption="My listings" rows={rows} />
      <p role="status">{lastAction}</p>
    </div>
  );
}

export const Tables: StoryObj = { render: () => <TableExample /> };
