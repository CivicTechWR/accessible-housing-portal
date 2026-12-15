import type { ReactNode } from "react";

import { ListingImageCarousel } from "../listing-image-carousel/ListingImageCarousel";
import { Button } from "../ui/button";
import { CardHeader, CardTitle, CardDescription, CardAction, CardContent, Card } from "../ui/card";
import { buildAddress } from "@/lib/address";
import { HOUSING_DEFINITIONS } from "@/shared/housing-definitions";
import { InfoPopover } from "@/components/info-popover/InfoPopover";
import {
  LISTING_BUILDING_TYPE_LABELS,
  UTILITY_INCLUDED_LABELS,
  UTILITY_INCLUDED_VALUES,
  type ListingBuildingType,
  type ListingDetails as ListingDetailsData,
  type UtilityIncluded,
} from "@/shared/schemas/listings";
import { HEATING_TYPE_LABELS, type HeatingType } from "@/shared/heating-type";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import { ListingApplyButton } from "./ListingApplyButton";

type ListingImage = {
  url: string;
  caption: string;
};

type ListingFeatureCategory = ListingDetailsData["features"][number];

export interface ListingDetailProps {
  title?: string;
  editUrl?: string;
  price: number;
  description?: string;
  buildingType?: ListingBuildingType;
  leaseTermMonths?: number;
  depositInfo?: string;
  /** ISO date string (YYYY-MM-DD). */
  availableOn?: string;
  unitNumber?: string;
  street1: string;
  street2?: string;
  city: string;
  postalCode?: string;
  beds: number;
  baths: number;
  sqft: number | null;
  heatingType?: HeatingType;
  utilitiesIncluded?: UtilityIncluded[];
  contactRole?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  applicationUrl?: string;
  applicationEmail?: string;
  applicationPhone?: string;
  applicationInstructions?: string;
  images: ListingImage[];
  timeAgo: string;
  features: ListingFeatureCategory[];
  embedded?: boolean;
  walkScore?: ReactNode;
  neighbourhood?: ReactNode;
}

function formatAvailableDate(isoDate: string) {
  const parsed = parseISO(isoDate);
  return Number.isNaN(parsed.getTime()) ? isoDate : format(parsed, "MMMM d, yyyy");
}

function featureCategories(categories: ListingFeatureCategory[], accessibility: boolean) {
  return categories
    .map(({ categoryName, features }) => ({
      categoryName,
      features: features.filter((feature) => feature.isAccessibilityFeature === accessibility),
    }))
    .filter((category) => category.features.length > 0);
}

function FeatureSection({
  title,
  features,
}: {
  title: string;
  features: ListingFeatureCategory[];
}) {
  return (
    <Card role="region" aria-label={title}>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {features.length === 0 && <p>No accessibility features listed.</p>}
        {features.map((category) => (
          <section key={category.categoryName} className="space-y-2">
            <h3 className="text-sm text-foreground">{category.categoryName}</h3>
            {/* Safari drops list semantics from a list without markers unless the role is set. */}
            <ul role="list" className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {category.features.map((feature) => {
                // The listings API sends a feature's name as its description when it has none.
                const featureDescription = feature.description.trim();
                const hasDescription =
                  featureDescription !== "" && featureDescription !== feature.name;
                return (
                  <li key={feature.name} className="wrap-anywhere text-sm">
                    <p className="font-medium text-foreground">{feature.name}</p>
                    {hasDescription && (
                      <p className="text-muted-foreground">{featureDescription}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

export function ListingDetails({
  title,
  editUrl,
  price,
  description,
  buildingType,
  leaseTermMonths,
  depositInfo,
  availableOn,
  city,
  beds,
  baths,
  sqft,
  heatingType,
  utilitiesIncluded,
  contactRole,
  contactName,
  contactEmail,
  contactPhone,
  applicationUrl,
  applicationEmail,
  applicationPhone,
  applicationInstructions,
  images,
  timeAgo,
  features,
  unitNumber,
  street1,
  street2,
  postalCode,
  embedded = false,
  walkScore,
  neighbourhood,
}: ListingDetailProps) {
  const address = buildAddress({ unitNumber, street1, street2, city, postalCode });
  const accessibilityFeatures = featureCategories(features, true);
  const otherFeatures = featureCategories(features, false);
  const rentalCost = `$${price.toLocaleString()}`;
  const WrapperElement = embedded ? "section" : "main";

  const trimmedDescription = description?.trim();

  const rentalDetailRows: Array<{
    label: string;
    value: string;
    info?: { label: string; description: string };
    fullWidth?: boolean;
    preserveWhitespace?: boolean;
  }> = [
    { label: "Address", value: address || "Address Here", fullWidth: true },
    ...(depositInfo?.trim()
      ? [
          {
            label: "Deposit",
            value: depositInfo.trim(),
            fullWidth: true,
            preserveWhitespace: true,
          },
        ]
      : []),
    { label: "Rental Cost", value: rentalCost },
    ...(buildingType
      ? [{ label: "Building Type", value: LISTING_BUILDING_TYPE_LABELS[buildingType] }]
      : []),
    { label: "Bedrooms", value: String(beds) },
    { label: "Bathrooms", value: String(baths) },
    ...(sqft !== null ? [{ label: "Square Feet", value: `${sqft.toLocaleString()} sqft` }] : []),
    ...(heatingType
      ? [{ label: "Primary heating type", value: HEATING_TYPE_LABELS[heatingType] }]
      : []),
    {
      label: "Utilities Included",
      value:
        utilitiesIncluded && utilitiesIncluded.length > 0
          ? UTILITY_INCLUDED_VALUES.filter((utility) => utilitiesIncluded.includes(utility))
              .map((utility) => UTILITY_INCLUDED_LABELS[utility])
              .join(", ")
          : "None listed",
    },
    ...(leaseTermMonths
      ? [
          {
            label: "Initial Lease Term",
            value: `${leaseTermMonths}-month lease`,
            info: {
              label: HOUSING_DEFINITIONS.leaseTerm.label,
              description: `${HOUSING_DEFINITIONS.leaseTerm.description} ${HOUSING_DEFINITIONS.leaseTerm.searcherNote}`,
            },
          },
        ]
      : []),
    ...(availableOn ? [{ label: "Available", value: formatAvailableDate(availableOn) }] : []),
    { label: "Posted", value: timeAgo },
  ];
  const generalEmail = contactEmail?.trim();
  const generalPhone = contactPhone?.trim();
  const applyUrl = applicationUrl?.trim();
  const applyEmail = applicationEmail?.trim();
  const applyPhone = applicationPhone?.trim();
  const instructions = applicationInstructions?.trim();
  const sharesEmail = Boolean(
    applyEmail && generalEmail && applyEmail.toLowerCase() === generalEmail.toLowerCase(),
  );
  const sharesPhone = Boolean(
    applyPhone &&
    generalPhone &&
    applyPhone.replace(/[()\s.-]/g, "") === generalPhone.replace(/[()\s.-]/g, ""),
  );
  const hasContactMethod = Boolean(generalEmail || generalPhone);
  const allContactMethodsShared =
    hasContactMethod && (!generalEmail || sharesEmail) && (!generalPhone || sharesPhone);
  const contactRows = [
    { label: "Email", value: generalEmail, href: `mailto:${generalEmail}`, shared: sharesEmail },
    { label: "Phone", value: generalPhone, href: `tel:${generalPhone}`, shared: sharesPhone },
  ].filter((row): row is typeof row & { value: string } => Boolean(row.value));
  const applicationRows = [
    {
      label: "Application email",
      value: sharesEmail ? undefined : applyEmail,
      href: `mailto:${applyEmail}`,
    },
    {
      label: "Application phone",
      value: sharesPhone ? undefined : applyPhone,
      href: `tel:${applyPhone}`,
    },
  ].filter((row): row is typeof row & { value: string } => Boolean(row.value));
  const hasContactDetails = Boolean(contactName?.trim() || contactRole?.trim() || hasContactMethod);
  const hasApplicationMethod = Boolean(applyUrl || applyEmail || applyPhone);

  const wrapperClasses = embedded ? "w-full" : "min-h-screen bg-muted/30 px-4 py-8 sm:px-6 lg:px-8";
  const contentClasses = embedded
    ? "mx-auto flex w-full max-w-5xl flex-col gap-6"
    : "mx-auto flex w-full max-w-4xl flex-col gap-6";

  return (
    <WrapperElement className={wrapperClasses}>
      <div className={contentClasses}>
        <div className="flex items-center justify-between gap-3">
          <div className="wrap-anywhere">
            <h1>{address}</h1>
            {title && <h2>{title}</h2>}
            <h3 className="sm:text-xl">{`${rentalCost}/month`}</h3>
          </div>
          {editUrl ? (
            <Button asChild>
              <Link href={editUrl}>Edit listing</Link>
            </Button>
          ) : null}
        </div>

        {images.length > 0 && <ListingImageCarousel images={images} altPrefix={address} />}

        {trimmedDescription && (
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line wrap-anywhere text-sm text-foreground">
                {trimmedDescription}
              </p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Rental Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {rentalDetailRows.map((row) => (
                <div
                  key={row.label}
                  className={`bg-background p-3 ${row.fullWidth ? "sm:col-span-2" : ""}`}
                >
                  <dt className="flex items-center gap-1 text-xs uppercase tracking-wide text-muted-foreground">
                    {row.label}
                    {row.info && <InfoPopover {...row.info} />}
                  </dt>
                  <dd
                    className={`mt-1 wrap-anywhere text-sm font-medium text-foreground${
                      row.preserveWhitespace ? " whitespace-pre-line" : ""
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <FeatureSection title="Accessibility features" features={accessibilityFeatures} />
        {otherFeatures.length > 0 && (
          <FeatureSection title="Other features" features={otherFeatures} />
        )}

        {walkScore}
        {neighbourhood}

        <Card>
          <CardHeader className="gap-x-4 gap-y-2 border-b">
            <CardTitle>
              <h2 className="text-base font-semibold">Contact and applications</h2>
            </CardTitle>
            {(hasContactMethod || hasApplicationMethod || instructions) && (
              <CardDescription className="text-sm">
                Apply directly with the housing lister, outside this portal.
              </CardDescription>
            )}
            {applyUrl && (
              <CardAction>
                <ListingApplyButton applicationUrl={applyUrl} />
              </CardAction>
            )}
          </CardHeader>
          <CardContent className="space-y-6">
            {(hasContactDetails || applicationRows.length > 0) && (
              <div
                className={
                  hasContactDetails && applicationRows.length > 0
                    ? "grid gap-6 sm:grid-cols-2"
                    : "grid gap-6"
                }
              >
                {hasContactDetails && (
                  <section className="min-w-0 space-y-3">
                    <h3 className="text-sm font-semibold">
                      {allContactMethodsShared
                        ? "For questions and applications"
                        : "General enquiries"}
                    </h3>
                    {(contactName?.trim() || contactRole?.trim()) && (
                      <div>
                        {contactName?.trim() && (
                          <p className="wrap-anywhere text-sm font-medium">{contactName.trim()}</p>
                        )}
                        {contactRole?.trim() && (
                          <p className="wrap-anywhere text-sm text-muted-foreground">
                            {contactRole.trim()}
                          </p>
                        )}
                      </div>
                    )}
                    {contactRows.length > 0 && (
                      <dl className="space-y-2">
                        {contactRows.map((row) => (
                          <div key={row.label} className="min-w-0">
                            <dt className="sr-only">{row.label}</dt>
                            <dd className="wrap-anywhere text-sm leading-relaxed">
                              <a
                                href={row.href}
                                className="text-primary-text underline-offset-4 hover:underline"
                              >
                                {row.value}
                              </a>
                              {row.shared && !allContactMethodsShared && (
                                <span className="block text-xs text-muted-foreground">
                                  Also for applications
                                </span>
                              )}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </section>
                )}
                {applicationRows.length > 0 && (
                  <section
                    className={
                      hasContactDetails
                        ? "min-w-0 space-y-3 border-t pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6"
                        : "min-w-0 space-y-3"
                    }
                  >
                    <h3 className="text-sm font-semibold">Applications</h3>
                    <dl className="space-y-2">
                      {applicationRows.map((row) => (
                        <div key={row.label} className="min-w-0">
                          <dt className="sr-only">{row.label}</dt>
                          <dd className="wrap-anywhere text-sm leading-relaxed">
                            <a
                              href={row.href}
                              className="text-primary-text underline-offset-4 hover:underline"
                            >
                              {row.value}
                            </a>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}
              </div>
            )}
            {!hasApplicationMethod && hasContactMethod && (
              <p className="text-sm text-muted-foreground">
                Contact the lister to ask how to apply.
              </p>
            )}
            {instructions && (
              <figure className="space-y-3 border-t pt-4">
                <figcaption className="space-y-1">
                  <h3 className="text-sm font-semibold">Additional application information</h3>
                  <p className="text-xs text-muted-foreground">From the housing lister</p>
                </figcaption>
                <blockquote className="whitespace-pre-line wrap-anywhere rounded-r-md border-l-2 border-primary/30 bg-muted/40 px-4 py-3 text-sm leading-relaxed">
                  {instructions}
                </blockquote>
              </figure>
            )}
            {!hasContactDetails && !hasApplicationMethod && !instructions && (
              <p className="text-sm text-muted-foreground">
                The lister hasn&apos;t provided contact or application details for this listing yet.
                Please check back later.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </WrapperElement>
  );
}
