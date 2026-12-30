import {
  UniversalAccessIcon,
  Search01Icon,
  Location01Icon,
  FilterHorizontalIcon,
  Home03Icon,
  BedDoubleIcon,
  Bathtub01Icon,
  Image01Icon,
  User03Icon,
  PencilEdit02Icon,
  Delete02Icon,
  MapsLocation01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { AccessibilitySection } from "../design-system/Accessibility";
import { BrandMark } from "./BrandMark";

const meta = { title: "Foundations" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Identity: Story = {
  render: () => (
    <>
      <h1>Visual identity</h1>
      <p className="mt-2 text-lead text-muted-foreground">
        Accessible Housing Portal and Home Hub share a mark, typeface and palette. Switch sites to
        compare the names.
      </p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="grid h-52 place-items-center bg-[linear-gradient(var(--border)_1px,transparent_1px),linear-gradient(90deg,var(--border)_1px,transparent_1px)] bg-size-[1rem_1rem] bg-center">
            <BrandMark className="size-36" />
          </div>
          <div className="p-5">
            <h2>House and ramp</h2>
            <p className="mt-2 text-muted-foreground">
              Pair the mark with the site name. Use the mark alone for the browser icon.
            </p>
          </div>
        </section>
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex h-52 items-center justify-between gap-3 bg-primary px-5 text-primary-foreground">
            <span
              aria-hidden="true"
              className="text-8xl font-semibold tracking-tighter lg:text-9xl"
            >
              Aa
            </span>
            <div className="space-y-1 text-right">
              <p>Regular</p>
              <p className="font-medium">Medium</p>
              <p className="font-bold">Bold</p>
            </div>
          </div>
          <div className="p-5">
            <h2>Lexend</h2>
            <p className="mt-2 text-muted-foreground">
              Use one typeface throughout. Give longer names room to wrap on a phone.
            </p>
          </div>
        </section>
        <div className="sm:col-span-2">
          <AccessibilitySection>
            <p className="max-w-prose text-muted-foreground">
              The dotted strip echoes tactile paving. Use it to introduce an accessibility section.
              Name each feature in words, including those related to vision and hearing.
            </p>
          </AccessibilitySection>
        </div>
      </div>
    </>
  ),
};

const pairs = [
  ["Primary", "bg-primary text-primary-foreground", "Main action"],
  ["Signal", "bg-signal text-signal-foreground", "Accessibility mark"],
  ["Signal soft", "bg-signal-soft text-signal-soft-foreground", "Step-free entrance"],
  ["Background", "bg-background text-foreground", "Page text"],
  ["Card", "bg-card text-primary-text", "Links on a card"],
  ["Muted", "bg-muted text-muted-foreground", "Supporting text"],
  ["Success", "bg-success text-success-foreground", "Listing published"],
  ["Warning", "bg-warning text-warning-foreground", "Unpublished changes"],
  ["Info", "bg-info text-info-foreground", "Applications open May 1"],
  ["Error", "bg-error text-error-foreground", "Enter the monthly rent"],
] as const;

export const Colour: Story = {
  render: () => (
    <>
      <h1>Colour pairs</h1>
      <p className="mt-2 max-w-prose text-lead text-muted-foreground">
        Blue signals actions. Reserve yellow for accessibility information. A warning has its own
        colour and always explains what needs attention.
      </p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {pairs.map(([name, colours, example]) => (
          <li key={name} className="overflow-hidden rounded-xl border bg-card">
            <div className={`flex min-h-24 items-center p-4 font-medium ${colours}`}>{example}</div>
            <div className="grid gap-1 border-t p-4">
              <h2 className="text-base">{name}</h2>
              <code className="text-xs break-words text-muted-foreground">{colours}</code>
            </div>
          </li>
        ))}
      </ul>
    </>
  ),
};

const typeSamples = [
  [
    "Page title",
    "28 / 32 px",
    <p className="text-title leading-tight font-bold tracking-tight sm:text-title-lg">
      Browse listings
    </p>,
  ],
  ["Section", "20 / 24 px", <h2>Accessibility features</h2>],
  ["Subheading", "18 px", <h3>Building amenities</h3>],
  ["Lead", "17 px", <p className="text-lead">Find a home that meets your needs.</p>],
  ["Body", "16 px", <p>The main entrance has a ramp and an automatic door.</p>],
  ["Label", "15 px", <p className="text-label font-medium">Monthly rent</p>],
  ["Supporting", "14 px", <p className="text-sm">Heating and water included</p>],
  ["Caption", "13 px", <p className="text-xs">Available March 15</p>],
] as const;

export const Typography: Story = {
  render: () => (
    <>
      <h1>Typography</h1>
      <p className="mt-2 max-w-prose text-lead text-muted-foreground">
        Keep body text and form entries at 16 px or larger. Paired sizes show phone and desktop
        defaults.
      </p>
      <dl className="mt-6 divide-y rounded-xl border bg-card px-5">
        {typeSamples.map(([role, size, sample]) => (
          <div key={role} className="grid items-baseline gap-2 py-4 sm:grid-cols-[10rem_1fr]">
            <dt className="text-sm font-medium text-muted-foreground">
              {role} <span className="block font-mono text-xs">{size}</span>
            </dt>
            <dd>{sample}</dd>
          </div>
        ))}
      </dl>
    </>
  ),
};

export const Spacing: Story = {
  name: "Spacing and corners",
  render: () => (
    <>
      <h1>Spacing and corners</h1>
      <p className="mt-2 max-w-prose text-lead text-muted-foreground">
        Keep labels close to their fields. Leave more space between groups of fields and sections.
      </p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <section className="rounded-xl border bg-card p-5">
          <h2>Spacing</h2>
          <ul className="mt-5 grid gap-4">
            {[1, 2, 3, 4, 5, 6, 8, 10].map((step) => (
              <li className="flex items-center gap-5" key={step}>
                <code className="w-16 text-sm">{step * 4} px</code>
                <span
                  className="h-4 bg-primary"
                  style={{ width: `calc(var(--spacing) * ${step})` }}
                />
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border bg-card p-5">
          <h2>Corner radius</h2>
          <ul className="mt-5 grid gap-5">
            {[
              ["rounded-sm", "Status labels"],
              ["rounded-md", "Feature labels"],
              ["rounded-lg", "Buttons and inputs"],
              ["rounded-xl", "Cards and photos"],
            ].map(([radius, label]) => (
              <li className="flex items-center gap-4" key={radius}>
                <span className={`size-14 shrink-0 border border-input bg-muted ${radius}`} />
                <div>
                  {label}
                  <code className="block text-sm text-muted-foreground">{radius}</code>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  ),
};

const icons = [
  ["Home", Home03Icon],
  ["Search", Search01Icon],
  ["Location", Location01Icon],
  ["Filters", FilterHorizontalIcon],
  ["Accessibility", UniversalAccessIcon],
  ["Bedrooms", BedDoubleIcon],
  ["Bathrooms", Bathtub01Icon],
  ["Photos", Image01Icon],
  ["Account", User03Icon],
  ["Edit", PencilEdit02Icon],
  ["Delete", Delete02Icon],
  ["Map", MapsLocation01Icon],
] as const;

export const Iconography: Story = {
  render: () => (
    <>
      <h1>Iconography</h1>
      <p className="mt-2 max-w-prose text-lead text-muted-foreground">
        Pair an icon with a label. When space is tight, give the button an accessible name and hide
        its icon from screen readers.
      </p>
      <ul className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3 lg:grid-cols-4">
        {icons.map(([label, icon]) => (
          <li key={label} className="grid justify-items-center gap-3 bg-card px-2 py-6 text-sm">
            <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden />
            {label}
          </li>
        ))}
      </ul>
    </>
  ),
};

export const Shadows: Story = {
  render: () => (
    <>
      <h1>Shadows and overlays</h1>
      <p className="mt-2 max-w-prose text-lead text-muted-foreground">
        Keep content on the page close to its background. Reserve deeper shadows for a menu, dialog
        or sheet above it.
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {[
          ["Card", "shadow-surface"],
          ["Menu", "shadow-floating"],
          ["Dialog", "shadow-panel"],
        ].map(([label, shadow]) => (
          <div className={`grid gap-2 rounded-xl border bg-card p-6 ${shadow}`} key={label}>
            <h2 className="text-lg">{label}</h2>
            <code className="text-sm text-muted-foreground">{shadow}</code>
          </div>
        ))}
      </div>
      <div className="mt-10 grid place-items-center rounded-xl bg-overlay p-8">
        <div className="space-y-2 rounded-xl border bg-card p-5 shadow-panel">
          <h2 className="text-lg">Dialog backdrop</h2>
          <code className="text-sm text-muted-foreground">bg-overlay</code>
        </div>
      </div>
    </>
  ),
};
