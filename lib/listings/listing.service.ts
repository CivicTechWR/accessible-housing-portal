import "server-only";

import { asc, desc, type SQL } from "drizzle-orm";

import { listings, type ListingCustomFields } from "@/db/schema";
import { formatListingAddress } from "@/lib/address";
import type { getOptionalSession } from "@/lib/auth/session";
import {
  buildDuplicateListingTitle,
  buildListingFeatureCategories,
  centsToDollars,
  dollarsToCents,
  getListingImageUrl,
  formatListingTimeAgo,
  getDisplayAccessibilityFeatures,
  getEnabledBooleanCustomFieldKeys,
  getOptionalListingText,
  mergeListingCustomFields,
  resolveListingStatusTimestamps,
  selectDuplicateCustomFields,
} from "@/lib/listings/store";
import {
  andListingSpecifications,
  listingAvailableBySpecification,
  listingBathroomsAtLeastSpecification,
  listingBathroomsSpecification,
  listingBedroomsAtLeastSpecification,
  listingBedroomsSpecification,
  listingFeatureDefinitionsSpecification,
  listingMinRentSpecification,
  listingMaxRentSpecification,
  listingNeighbourhoodSpecification,
  listingOwnerSpecification,
  listingSearchSpecification,
  listingStatusSpecification,
} from "@/lib/listings/listing.specifications";
import {
  archiveListing,
  createDraftListing,
  duplicateListingGraph,
  findFeatureDefinitionApplicabilityByKeys,
  findListingImagesByListingIds,
  findListingImagesByListingId,
  findOwnerListings,
  findListingRecordById,
  findListingSummaries,
  findPublicBooleanFeatureDefinitions,
  updateListingGraph,
  type ListingRecord,
} from "@/lib/listings/listing.repository";
import { fail, succeed, type DomainResult } from "@/lib/http/domain-result";
import {
  canEditListing,
  canReadListing,
  canWriteListing,
  getListingListVisibility,
  type ListingActor,
} from "@/lib/policies/listing-policy";
import { getOptionalSession as getAuthSession } from "@/lib/auth/session";
import type {
  CreateDraftListingResponse,
  ArchiveListingResponse,
  DuplicateListingInput,
  DuplicateListingResponse,
  ListingByIdResponse,
  ListingDetails,
  ListingDuplicateScope,
  ListingEditorData,
  ListingEditorResponse,
  ListingIdParam,
  ListingListResponse,
  ListingMutationInput,
  ListingQuery,
  PatchListingInput,
  PatchListingResponse,
  ReplaceListingInput,
  ReplaceListingResponse,
} from "@/shared/schemas/listings";

type OptionalSessionResult = Awaited<ReturnType<typeof getOptionalSession>>;

export async function getListingsService(
  query: ListingQuery,
): Promise<DomainResult<ListingListResponse>> {
  // All listing routes are protected. The proxy only checks cookie presence,
  // so reads must validate the database session and current role here.
  // A fabricated cookie has no database session and must not receive listings.
  const optionalSession = await getAuthSession();

  if (!optionalSession.session || !optionalSession.authzUser) {
    return fail("unauthorized", "Unauthorized");
  }

  const actor = toListingActor(optionalSession);
  const page = query.page ? Number(query.page) : 1;
  const limit = query.limit ? Number(query.limit) : 20;
  const visibility = getListingListVisibility(actor, query.status ?? null);
  const selectedFeatures = normalizeQueryFeatures(query.features);
  const bedroomFilter = parseCountFilter(query.bedrooms);
  const bathroomFilter = parseCountFilter(query.bathrooms);

  if (!visibility.isAccessible) {
    return succeed({
      data: [],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
      },
    });
  }

  const publicBooleanDefinitions = await findPublicBooleanFeatureDefinitions();
  const filterableDefinitions = publicBooleanDefinitions.filter(
    (definition) => definition.isFilterable,
  );
  const selectedFeatureDefinitions = filterableDefinitions.filter((definition) =>
    selectedFeatures.includes(definition.key),
  );

  const where = andListingSpecifications(
    listingStatusSpecification(visibility.status),
    listingOwnerSpecification(visibility.ownerUserId),
    listingNeighbourhoodSpecification(query.neighbourhood ?? null),
    bedroomFilter.isAtLeast
      ? listingBedroomsAtLeastSpecification(bedroomFilter.value)
      : listingBedroomsSpecification(bedroomFilter.value),
    bathroomFilter.isAtLeast
      ? listingBathroomsAtLeastSpecification(bathroomFilter.value)
      : listingBathroomsSpecification(bathroomFilter.value),
    listingMinRentSpecification(query.minPrice ?? null),
    listingMaxRentSpecification(query.maxPrice ?? null),
    listingSearchSpecification(query.location ?? null),
    listingAvailableBySpecification(query.moveInDate ?? null),
    listingFeatureDefinitionsSpecification(selectedFeatureDefinitions),
  );

  const { total, rows, imageRows } = await findListingSummaries({
    where,
    page,
    limit,
    orderBy: getListingSortOrder(query.sort),
  });

  const imageByListingId = new Map<string, string>();
  const photoCountByListingId = new Map<string, number>();
  for (const image of imageRows) {
    if (!imageByListingId.has(image.listingId)) {
      imageByListingId.set(image.listingId, getListingImageUrl(image.id, image.imageUrl));
    }
    photoCountByListingId.set(
      image.listingId,
      (photoCountByListingId.get(image.listingId) ?? 0) + 1,
    );
  }

  return succeed({
    data: rows.map((row) => {
      const accessibilityFeatures = getDisplayAccessibilityFeatures(
        row.customFields,
        publicBooleanDefinitions,
      );
      const listingSummary = {
        id: row.id,
        title: row.title.trim() || undefined,
        price: centsToDollars(row.monthlyRentCents),
        address: formatListingAddress(row.street1, row.unitNumber),
        city: row.city,
        beds: row.bedrooms,
        baths: row.bathrooms,
        sqft: row.squareFeet,
        accessibilityFeatures: accessibilityFeatures.length > 0 ? accessibilityFeatures : undefined,
        imageUrl: imageByListingId.get(row.id),
        photoCount: photoCountByListingId.get(row.id) ?? 0,
        availableOn: row.availableOn ?? undefined,
        timeAgo: formatListingTimeAgo(row.publishedAt, row.createdAt),
      };

      if (row.latitude === null || row.longitude === null) {
        return listingSummary;
      }

      return {
        ...listingSummary,
        lat: row.latitude,
        lng: row.longitude,
      };
    }),
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  });
}

function parseCountFilter(rawValue: string | undefined) {
  if (!rawValue) {
    return {
      isAtLeast: false,
      value: null,
    };
  }

  const isAtLeast = rawValue.endsWith("+");
  const normalized = isAtLeast ? rawValue.slice(0, -1) : rawValue;

  return {
    isAtLeast,
    value: Number.parseInt(normalized, 10),
  };
}

function normalizeQueryFeatures(features: ListingQuery["features"]) {
  if (!features) {
    return [];
  }

  const normalizedFeatures = Array.isArray(features) ? features : features.split(",");

  return normalizedFeatures
    .map((feature) => feature.trim())
    .filter((feature) => feature.length > 0);
}

// Offset paging needs a total order, or a page boundary that falls inside a run of equal sort
// values can repeat or skip rows. The unique id breaks those ties.
function getListingSortOrder(sort: ListingQuery["sort"]): SQL<unknown>[] {
  switch (sort) {
    case "oldest":
      return [asc(listings.publishedAt), asc(listings.createdAt), asc(listings.id)];
    case "price_asc":
      return [
        asc(listings.monthlyRentCents),
        desc(listings.publishedAt),
        desc(listings.createdAt),
        asc(listings.id),
      ];
    case "price_desc":
      return [
        desc(listings.monthlyRentCents),
        desc(listings.publishedAt),
        desc(listings.createdAt),
        asc(listings.id),
      ];
    case "newest":
    default:
      return [desc(listings.publishedAt), desc(listings.createdAt), asc(listings.id)];
  }
}

export async function getListingByIdService(
  listingId: ListingIdParam,
): Promise<DomainResult<ListingByIdResponse>> {
  // Authoritative check: cookie presence alone (proxy) is not sufficient.
  const optionalSession = await getAuthSession();

  if (!optionalSession.session || !optionalSession.authzUser) {
    return fail("unauthorized", "Unauthorized");
  }

  const actor = toListingActor(optionalSession);
  const listing = await findListingRecordById(listingId);

  if (!listing) {
    return fail("not_found", "Listing not found");
  }

  if (
    !canReadListing(
      {
        ownerUserId: listing.property.ownerUserId,
        status: listing.status,
      },
      actor,
    )
  ) {
    return fail("not_found", "Listing not found");
  }

  const details = await buildListingDetailsResponse(listing);

  return succeed({
    data: {
      ...details,
      editUrl:
        actor.userId === listing.property.ownerUserId ? `/listing-form/${listing.id}` : undefined,
    },
  });
}

export async function getListingEditorByIdService(
  listingId: ListingIdParam,
): Promise<DomainResult<ListingEditorResponse>> {
  const actorResult = await requireListingWriteActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const listing = await findListingRecordById(listingId);

  if (!listing) {
    return fail("not_found", "Listing not found");
  }

  if (
    !canEditListing(
      {
        ownerUserId: listing.property.ownerUserId,
        status: listing.status,
      },
      actorResult.value.actor,
    )
  ) {
    return fail("not_found", "Listing not found");
  }

  const data = await buildListingEditorData(listing);

  return succeed({
    data: {
      id: listing.id,
      ...data,
    },
  });
}

export async function createDraftListingService(): Promise<
  DomainResult<CreateDraftListingResponse>
> {
  const actorResult = await requireListingWriteActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const listing = await createDraftListing({
    actorUserId: actorResult.value.actor.userId,
  });

  return succeed({
    message: "Draft listing created",
    data: {
      id: listing.id,
    },
  });
}

export async function duplicateListingByIdService(
  listingId: ListingIdParam,
  input: DuplicateListingInput,
): Promise<DomainResult<DuplicateListingResponse>> {
  const actorResult = await requireListingWriteActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const listing = await findListingRecordById(listingId);

  if (!listing) {
    return fail("not_found", "Listing not found");
  }

  if (
    !canEditListing(
      {
        ownerUserId: listing.property.ownerUserId,
        status: listing.status,
      },
      actorResult.value.actor,
    )
  ) {
    return fail("not_found", "Listing not found");
  }

  if (listing.status === "archived") {
    return fail("forbidden", "Archived listings cannot be duplicated");
  }

  const { scope, copyPhotos } = input;
  const duplicatedListing = await duplicateListingGraph({
    listingId,
    actorUserId: actorResult.value.actor.userId,
    title: buildDuplicateListingTitle(listing.title),
    scope,
    copyPhotos,
    customFields: await resolveDuplicateCustomFields(listing.customFields, scope),
  });

  return succeed({
    message: "Listing duplicated",
    data: {
      id: duplicatedListing.id,
    },
  });
}

async function resolveDuplicateCustomFields(
  customFields: ListingCustomFields,
  scope: ListingDuplicateScope,
): Promise<ListingCustomFields> {
  if (scope === "all") {
    return customFields;
  }

  const definitions = await findFeatureDefinitionApplicabilityByKeys(Object.keys(customFields));

  return selectDuplicateCustomFields({
    customFields,
    applicabilityByKey: new Map(
      definitions.map((definition) => [definition.key, definition.appliesTo]),
    ),
    scope,
  });
}

export async function getMyListingsService(): Promise<
  DomainResult<{
    data: Array<{
      id: string;
      title: string;
      status: "draft" | "published" | "archived";
      price: number;
      address: string;
      city: string;
      unitNumber?: string;
      beds: number;
      baths: number;
      sqft: number | null;
      imageUrl?: string;
      imageCount: number;
      updatedAt: string;
      publishedAt?: string;
      editUrl: string;
      viewUrl: string;
    }>;
  }>
> {
  const actorResult = await requireListingWriteActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const rows = await findOwnerListings(actorResult.value.actor.userId);
  const listingIds = rows.map((row) => row.id);
  const imageRows = await findListingImagesByListingIds(listingIds);
  const imageByListingId = new Map<string, string>();
  const imageCountByListingId = new Map<string, number>();

  for (const image of imageRows) {
    if (!imageByListingId.has(image.listingId)) {
      imageByListingId.set(image.listingId, getListingImageUrl(image.id, image.imageUrl));
    }

    imageCountByListingId.set(
      image.listingId,
      (imageCountByListingId.get(image.listingId) ?? 0) + 1,
    );
  }

  return succeed({
    data: rows.map((row) => ({
      id: row.id,
      title: row.title || "Untitled draft",
      status: row.status,
      price: centsToDollars(row.monthlyRentCents),
      address: formatListingAddress(row.street1, row.unitNumber) || "Address pending",
      city: row.city || "Location pending",
      unitNumber: row.unitNumber?.trim() || undefined,
      beds: row.bedrooms,
      baths: row.bathrooms,
      sqft: row.squareFeet,
      imageUrl: imageByListingId.get(row.id),
      imageCount: imageCountByListingId.get(row.id) ?? 0,
      updatedAt: row.updatedAt.toISOString(),
      publishedAt: row.publishedAt?.toISOString(),
      editUrl: `/listing-form/${row.id}`,
      viewUrl: `/listings/${row.id}`,
    })),
  });
}

export async function replaceListingByIdService(input: {
  listingId: ListingIdParam;
  payload: ReplaceListingInput;
}): Promise<DomainResult<ReplaceListingResponse>> {
  return updateListingById({
    ...input,
    method: "replace",
  });
}

export async function patchListingByIdService(input: {
  listingId: ListingIdParam;
  payload: PatchListingInput;
}): Promise<DomainResult<PatchListingResponse>> {
  return updateListingById({
    ...input,
    method: "patch",
  });
}

type ListingUpdateOperation =
  | {
      method: "replace";
      listingId: ListingIdParam;
      payload: ReplaceListingInput;
    }
  | {
      method: "patch";
      listingId: ListingIdParam;
      payload: PatchListingInput;
    };

async function updateListingById<TPayload extends ListingMutationInput>(
  input: ListingUpdateOperation & { payload: TPayload },
): Promise<DomainResult<{ message: string; data: { id: ListingIdParam } & TPayload }>> {
  const actorResult = await requireListingWriteActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const listing = await findListingRecordById(input.listingId);

  if (!listing) {
    return fail("not_found", "Listing not found");
  }

  if (
    !canEditListing(
      {
        ownerUserId: listing.property.ownerUserId,
        status: listing.status,
      },
      actorResult.value.actor,
    )
  ) {
    return fail("not_found", "Listing not found");
  }

  const publicBooleanDefinitions = await findPublicBooleanFeatureDefinitions();
  const nextCustomFields = mergeListingCustomFields(
    listing.customFields,
    input.payload,
    publicBooleanDefinitions,
  );
  const unit = input.payload.unit;
  const nextStatus = input.payload.status ?? listing.status;

  const statusTimestamps = resolveListingStatusTimestamps(nextStatus, {
    publishedAt: listing.publishedAt,
    archivedAt: listing.archivedAt,
  });
  const monthlyRentCents = dollarsToCents(unit?.rent) ?? listing.monthlyRentCents;

  await updateListingGraph({
    actorUserId: actorResult.value.actor.userId,
    listingId: input.listingId,
    propertyId: listing.property.id,
    property: {
      name: input.payload.name ?? listing.property.name,
      street1: input.payload.address?.street ?? listing.property.street1,
      street2: preserveWhenUndefined(input.payload.address?.street2, listing.property.street2),
      city: input.payload.address?.city ?? listing.property.city,
      province: input.payload.address?.province ?? listing.property.province,
      postalCode: input.payload.address?.postalCode ?? listing.property.postalCode,
      neighbourhood: preserveWhenUndefined(
        input.payload.address?.neighbourhood,
        listing.property.neighbourhood,
      ),
      latitude: preserveWhenUndefined(input.payload.address?.latitude, listing.property.latitude),
      longitude: preserveWhenUndefined(
        input.payload.address?.longitude,
        listing.property.longitude,
      ),
      contactName: input.payload.contact?.name ?? listing.property.contactName,
      contactRole: preserveWhenUndefined(input.payload.contact?.role, listing.property.contactRole),
      contactEmail: input.payload.contact?.email ?? listing.property.contactEmail,
      contactPhone: input.payload.contact?.phone ?? listing.property.contactPhone,
    },
    listing: {
      title: input.payload.title ?? listing.title,
      description: preserveWhenUndefined(input.payload.description, listing.description),
      status: nextStatus,
      unitNumber:
        input.payload.unitNumber === undefined ? listing.unitNumber : input.payload.unitNumber,
      buildingType: input.payload.buildingType ?? listing.buildingType,
      bedrooms: unit?.bedrooms ?? listing.bedrooms,
      bathrooms: unit?.bathrooms ?? listing.bathrooms,
      squareFeet: preserveWhenUndefined(unit?.sqft, listing.squareFeet),
      monthlyRentCents,
      availableOn: preserveWhenUndefined(unit?.availableDate, listing.availableOn),
      leaseTermMonths: input.payload.leaseTermMonths ?? listing.leaseTermMonths,
      heatingType: preserveWhenUndefined(input.payload.heatingType, listing.heatingType),
      utilitiesIncluded: input.payload.utilitiesIncluded ?? listing.utilitiesIncluded,
      maxIncomeCents: listing.maxIncomeCents,
      depositInfo: preserveWhenUndefined(input.payload.depositInfo, listing.depositInfo),
      applicationUrl: preserveWhenUndefined(input.payload.applicationUrl, listing.applicationUrl),
      applicationEmail: preserveWhenUndefined(
        input.payload.applicationEmail,
        listing.applicationEmail,
      ),
      applicationPhone: preserveWhenUndefined(
        input.payload.applicationPhone,
        listing.applicationPhone,
      ),
      applicationInstructions: preserveWhenUndefined(
        input.payload.applicationInstructions,
        listing.applicationInstructions,
      ),
      customFields: nextCustomFields,
      publishedAt: statusTimestamps.publishedAt,
      archivedAt: statusTimestamps.archivedAt,
    },
    images: input.payload.images,
    imageAltTextBase: input.payload.name ?? listing.title,
  });

  return succeed({
    message: "Listing updated",
    data: {
      id: input.listingId,
      ...input.payload,
    },
  });
}

export async function archiveListingByIdService(
  listingId: ListingIdParam,
): Promise<DomainResult<ArchiveListingResponse>> {
  const actorResult = await requireListingWriteActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const listing = await findListingRecordById(listingId);

  if (!listing) {
    return fail("not_found", "Listing not found");
  }

  if (
    !canEditListing(
      {
        ownerUserId: listing.property.ownerUserId,
        status: listing.status,
      },
      actorResult.value.actor,
    )
  ) {
    return fail("not_found", "Listing not found");
  }

  await archiveListing({
    listingId,
    publishedAt: listing.publishedAt,
    actorUserId: actorResult.value.actor.userId,
  });

  return succeed({
    message: "Listing archived",
    data: {
      id: listingId,
    },
  });
}

async function requireListingWriteActor(): Promise<
  DomainResult<{
    actor: {
      userId: string;
      role: Exclude<ListingActor["role"], null>;
    };
  }>
> {
  const optionalSession = await getAuthSession();

  if (!optionalSession.session || !optionalSession.authzUser) {
    return fail("unauthorized", "Unauthorized");
  }

  const actor = {
    userId: optionalSession.session.user.id,
    role: optionalSession.authzUser.role,
  };

  if (!canWriteListing(actor)) {
    return fail("forbidden", "Forbidden");
  }

  return succeed({
    actor: {
      userId: actor.userId,
      role: actor.role,
    },
  });
}

function toListingActor(optionalSession: OptionalSessionResult): ListingActor {
  if (!optionalSession.session || !optionalSession.authzUser) {
    return {
      userId: null,
      role: null,
    };
  }

  return {
    userId: optionalSession.session.user.id,
    role: optionalSession.authzUser.role,
  };
}

async function buildListingDetailsResponse(listing: ListingRecord): Promise<ListingDetails> {
  const imageRows = await findListingImagesByListingId(listing.id);
  const featureDefinitions = await findPublicBooleanFeatureDefinitions();

  return {
    id: listing.id,
    title: listing.title,
    unitNumber: listing.unitNumber ?? undefined,
    price: centsToDollars(listing.monthlyRentCents),
    description: listing.description?.trim() ? listing.description.trim() : undefined,
    buildingType: listing.buildingType ?? undefined,
    leaseTermMonths: listing.leaseTermMonths ?? undefined,
    availableOn: listing.availableOn ?? undefined,
    address: {
      street1: listing.property.street1,
      street2: listing.property.street2 ?? undefined,
      city: listing.property.city,
      province: listing.property.province,
      postalCode: listing.property.postalCode,
    },
    beds: listing.bedrooms,
    baths: listing.bathrooms,
    sqft: listing.squareFeet,
    lat: listing.property.latitude ?? undefined,
    lng: listing.property.longitude ?? undefined,
    heatingType: listing.heatingType ?? undefined,
    utilitiesIncluded: [...listing.utilitiesIncluded],
    depositInfo: getOptionalListingText(listing.depositInfo),
    accessibilityFeatures: getDisplayAccessibilityFeatures(
      listing.customFields,
      featureDefinitions,
    ),
    images: imageRows.map((image) => ({
      url: getListingImageUrl(image.id, image.imageUrl),
      caption: image.altText ?? `${listing.title} image`,
    })),
    timeAgo: formatListingTimeAgo(listing.publishedAt, listing.createdAt),
    features: buildListingFeatureCategories(listing.customFields, featureDefinitions),
    contact:
      listing.property.contactName && listing.property.contactEmail && listing.property.contactPhone
        ? {
            name: listing.property.contactName,
            role: listing.property.contactRole ?? undefined,
            email: listing.property.contactEmail,
            phone: listing.property.contactPhone,
          }
        : undefined,
    applicationUrl: getOptionalListingText(listing.applicationUrl),
    applicationEmail: listing.applicationEmail?.trim() || undefined,
    applicationPhone: listing.applicationPhone?.trim() || undefined,
    applicationInstructions: listing.applicationInstructions?.trim() || undefined,
  };
}

async function buildListingEditorData(listing: ListingRecord): Promise<ListingEditorData> {
  const imageRows = await findListingImagesByListingId(listing.id);
  const enabledDefinitionKeys = getEnabledBooleanCustomFieldKeys(listing.customFields);
  const publicBooleanDefinitions = await findPublicBooleanFeatureDefinitions();
  const definitionsByKey = new Map(
    publicBooleanDefinitions.map((definition) => [definition.key, definition]),
  );
  const customFeatures = new Map<string, ListingEditorData["customFeatures"][number]>();

  for (const key of enabledDefinitionKeys) {
    const definition = definitionsByKey.get(key);

    if (!definition) {
      continue;
    }

    customFeatures.set(definition.key, {
      isAccessibilityFeature: definition.isAccessibilityFeature,
      category: definition.category,
      id: definition.key,
      name: definition.label,
      description: definition.description ?? definition.label,
    });
  }

  return {
    title: listing.title,
    description: listing.description ?? "",
    buildingType: listing.buildingType ?? "",
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    squareFeet: listing.squareFeet,
    monthlyRentCents: listing.monthlyRentCents,
    leaseTerm: listing.leaseTermMonths ?? undefined,
    heatingType: listing.heatingType ?? undefined,
    utilitiesIncluded: [...listing.utilitiesIncluded],
    depositInfo: getOptionalListingText(listing.depositInfo),
    images: imageRows.map((image) => ({
      id: image.id,
      url: getListingImageUrl(image.id, image.imageUrl),
      caption: image.altText ?? "",
    })),
    availableOn: listing.availableOn ?? undefined,
    status: listing.status,
    unitNumber: listing.unitNumber ?? undefined,
    name: listing.property.name,
    street1: listing.property.street1,
    street2: listing.property.street2 ?? undefined,
    city: listing.property.city,
    province: listing.property.province,
    postalCode: listing.property.postalCode,
    contactName: listing.property.contactName ?? "",
    contactRole: listing.property.contactRole ?? "",
    contactEmail: listing.property.contactEmail ?? "",
    contactPhone: listing.property.contactPhone ?? "",
    applicationUrl: getOptionalListingText(listing.applicationUrl),
    applicationEmail: listing.applicationEmail?.trim() || undefined,
    applicationPhone: listing.applicationPhone?.trim() || undefined,
    applicationInstructions: listing.applicationInstructions?.trim() || undefined,
    customFeatures: Array.from(customFeatures.values()),
  };
}

function preserveWhenUndefined<T>(nextValue: T | undefined, currentValue: T): T {
  return nextValue === undefined ? currentValue : nextValue;
}
