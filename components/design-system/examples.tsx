import { useState } from "react";
import { ArrowLeft01Icon, ArrowRight01Icon, ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { AccessibilitySection } from "./Accessibility";
import { ActionButton, IconButton } from "./Actions";
import { ListingSummaryCard } from "./Listings";
import { SidePanel } from "./Overlays";

// Links from the preview iframe should open the story in the full gallery.
export function storyLink(id: string, globals: Record<string, unknown>) {
  const site = globals.site === "homehub" ? "homehub" : "portal";
  const appearance = globals.appearance === "dark" ? "dark" : "light";
  return {
    target: "_parent",
    href: `./?path=/story/${id}&globals=site:${site};appearance:${appearance}`,
  };
}

export const features = ["Step-free entrance", "Elevator in building", "Lowered counters"];

// Both illustrations are generated photos of fictional housing.
const entrance = {
  path: "./images/entrance.webp",
  alt: "Ramp leading to the main entrance of a brick building",
};
const kitchen = {
  path: "./images/kitchen.webp",
  alt: "Kitchen with space beneath the sink for a seated person",
};

export const apartments = [
  {
    name: "Maple Court Apartments",
    rent: "$1,450",
    facts: "1 bed · 1 bath · 620 sq ft",
    location: "28 Maple Court, Kitchener",
    features: features.slice(0, 2),
    photo: entrance,
  },
  {
    name: "Cedar Lane Suites",
    rent: "$1,720",
    facts: "2 beds · 1 bath · 830 sq ft",
    location: "12 Cedar Lane, Waterloo",
    features: features.slice(1),
    photo: kitchen,
  },
] as const;

export function PhotoExample() {
  const [showKitchen, setShowKitchen] = useState(false);
  const photo = showKitchen ? kitchen : entrance;
  return (
    <div className="relative">
      <img src={photo.path} alt={photo.alt} className="aspect-[3/2] w-full object-cover" />
      <div className="absolute right-3 bottom-3 flex items-center gap-2 rounded-lg bg-photo-overlay p-1 text-sm text-primary-foreground">
        <IconButton
          tone="overlay"
          label="Previous photo"
          onClick={() => setShowKitchen(!showKitchen)}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-5" aria-hidden />
        </IconButton>
        <span aria-live="polite">{showKitchen ? 2 : 1} / 2</span>
        <IconButton tone="overlay" label="Next photo" onClick={() => setShowKitchen(!showKitchen)}>
          <HugeiconsIcon icon={ArrowRight01Icon} className="size-5" aria-hidden />
        </IconButton>
      </div>
    </div>
  );
}

export function ExampleListing({
  listing,
  gallery = false,
}: {
  listing: (typeof apartments)[number];
  gallery?: boolean;
}) {
  return (
    <ListingSummaryCard
      {...listing}
      photo={
        gallery ? (
          <PhotoExample />
        ) : (
          <img
            className="aspect-[16/9] w-full object-cover"
            src={listing.photo.path}
            alt={listing.photo.alt}
          />
        )
      }
      action={
        <SidePanel
          title={listing.name}
          description={listing.location}
          trigger={
            <ActionButton aria-label={`View listing for ${listing.name}`}>
              View listing <HugeiconsIcon icon={ArrowRight02Icon} className="size-5" aria-hidden />
            </ActionButton>
          }
        >
          <div className="space-y-4">
            <img
              className="aspect-[16/9] w-full rounded-xl object-cover"
              src={listing.photo.path}
              alt={listing.photo.alt}
            />
            <p>
              <strong>{listing.rent}/mo</strong> · {listing.facts}
            </p>
            <AccessibilitySection>
              {listing.features.length ? (
                <ul className="list-disc space-y-2 pl-5">
                  {listing.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              ) : (
                <p>No accessibility info</p>
              )}
            </AccessibilitySection>
            <h3>Other features</h3>
            <p>On-site parking</p>
          </div>
        </SidePanel>
      }
    />
  );
}
