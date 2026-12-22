import "server-only";

import { and, asc, desc, eq, inArray, notInArray, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  customListingFields,
  listingImages,
  listings,
  properties,
  type ListingCustomFields,
} from "@/db/schema";
import { buildDuplicateListingPlan, DEFAULT_PROPERTY_COUNTRY } from "@/lib/listings/store";
import type {
  ListingDuplicateScope,
  ListingIdParam,
  ListingMutationInput,
} from "@/shared/schemas/listings";

export type ListingRecord = NonNullable<Awaited<ReturnType<typeof findListingRecordById>>>;

export async function findListingSummaries(input: {
  where?: SQL<unknown>;
  page: number;
  limit: number;
  orderBy: SQL<unknown>[];
}) {
  const offset = (input.page - 1) * input.limit;

  const totalRows = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(listings)
    .innerJoin(properties, eq(listings.propertyId, properties.id))
    .where(input.where);
  const total = Number(totalRows[0]?.total ?? 0);

  const rows = await db
    .select({
      id: listings.id,
      monthlyRentCents: listings.monthlyRentCents,
      bedrooms: listings.bedrooms,
      bathrooms: listings.bathrooms,
      squareFeet: listings.squareFeet,
      customFields: listings.customFields,
      unitNumber: listings.unitNumber,
      publishedAt: listings.publishedAt,
      createdAt: listings.createdAt,
      street1: properties.street1,
      city: properties.city,
      latitude: properties.latitude,
      longitude: properties.longitude,
    })
    .from(listings)
    .innerJoin(properties, eq(listings.propertyId, properties.id))
    .where(input.where)
    .orderBy(...input.orderBy)
    .limit(input.limit)
    .offset(offset);

  const listingIds = rows.map((row) => row.id);
  const imageRows =
    listingIds.length > 0
      ? await db
          .select({
            id: listingImages.id,
            listingId: listingImages.listingId,
            imageUrl: listingImages.imageUrl,
            sortOrder: listingImages.sortOrder,
          })
          .from(listingImages)
          .where(inArray(listingImages.listingId, listingIds))
          .orderBy(asc(listingImages.sortOrder))
      : [];

  return { total, rows, imageRows };
}

export async function findListingRecordById(listingId: ListingIdParam) {
  const [listing] = await db
    .select({
      id: listings.id,
      title: listings.title,
      description: listings.description,
      status: listings.status,
      unitNumber: listings.unitNumber,
      buildingType: listings.buildingType,
      bedrooms: listings.bedrooms,
      bathrooms: listings.bathrooms,
      squareFeet: listings.squareFeet,
      monthlyRentCents: listings.monthlyRentCents,
      availableOn: listings.availableOn,
      leaseTermMonths: listings.leaseTermMonths,
      heatingType: listings.heatingType,
      utilitiesIncluded: listings.utilitiesIncluded,
      maxIncomeCents: listings.maxIncomeCents,
      depositInfo: listings.depositInfo,
      applicationUrl: listings.applicationUrl,
      applicationEmail: listings.applicationEmail,
      applicationPhone: listings.applicationPhone,
      applicationInstructions: listings.applicationInstructions,
      customFields: listings.customFields,
      publishedAt: listings.publishedAt,
      archivedAt: listings.archivedAt,
      createdAt: listings.createdAt,
      updatedAt: listings.updatedAt,
      property: {
        id: properties.id,
        ownerUserId: properties.ownerUserId,
        name: properties.name,
        street1: properties.street1,
        street2: properties.street2,
        city: properties.city,
        province: properties.province,
        postalCode: properties.postalCode,
        neighbourhood: properties.neighbourhood,
        latitude: properties.latitude,
        longitude: properties.longitude,
        contactName: properties.contactName,
        contactRole: properties.contactRole,
        contactEmail: properties.contactEmail,
        contactPhone: properties.contactPhone,
      },
    })
    .from(listings)
    .innerJoin(properties, eq(listings.propertyId, properties.id))
    .where(eq(listings.id, listingId))
    .limit(1);

  return listing ?? null;
}

export async function findListingImagesByListingId(listingId: ListingIdParam) {
  return db
    .select({
      id: listingImages.id,
      imageUrl: listingImages.imageUrl,
      altText: listingImages.altText,
    })
    .from(listingImages)
    .where(eq(listingImages.listingId, listingId))
    .orderBy(asc(listingImages.sortOrder));
}

export async function findListingImagesByListingIds(listingIds: string[]) {
  if (listingIds.length === 0) {
    return [];
  }

  return db
    .select({
      id: listingImages.id,
      listingId: listingImages.listingId,
      imageUrl: listingImages.imageUrl,
    })
    .from(listingImages)
    .where(inArray(listingImages.listingId, listingIds))
    .orderBy(asc(listingImages.listingId), asc(listingImages.sortOrder));
}

export async function createListingImageUpload(input: {
  uploadedByUserId: string;
  listingId: string;
  imageData: Buffer;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  width: number;
  height: number;
}) {
  const [sortOrderRow] = await db
    .select({
      nextSortOrder: sql<number>`coalesce(max(${listingImages.sortOrder}), -1) + 1`,
    })
    .from(listingImages)
    .where(eq(listingImages.listingId, input.listingId));

  const [image] = await db
    .insert(listingImages)
    .values({
      listingId: input.listingId,
      uploadedByUserId: input.uploadedByUserId,
      imageUrl: null,
      imageData: input.imageData,
      originalFilename: input.originalFilename,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      width: input.width,
      height: input.height,
      altText: null,
      sortOrder: sortOrderRow?.nextSortOrder ?? 0,
    })
    .returning({
      id: listingImages.id,
    });

  if (!image) {
    throw new Error("Failed to create image upload.");
  }

  return image;
}

export async function findListingImageById(imageId: string) {
  const [image] = await db
    .select({
      id: listingImages.id,
      listingId: listingImages.listingId,
      imageUrl: listingImages.imageUrl,
      imageData: listingImages.imageData,
      contentType: listingImages.contentType,
      sizeBytes: listingImages.sizeBytes,
      listingStatus: listings.status,
      listingOwnerUserId: properties.ownerUserId,
    })
    .from(listingImages)
    .innerJoin(listings, eq(listingImages.listingId, listings.id))
    .innerJoin(properties, eq(listings.propertyId, properties.id))
    .where(eq(listingImages.id, imageId))
    .limit(1);

  return image ?? null;
}

export async function findPublicFeatureDefinitionsByKeys(keys: string[]) {
  if (keys.length === 0) {
    return [];
  }

  return db
    .select({
      key: customListingFields.key,
      label: customListingFields.label,
      description: customListingFields.description,
      category: customListingFields.category,
      sortOrder: customListingFields.sortOrder,
    })
    .from(customListingFields)
    .where(and(inArray(customListingFields.key, keys), eq(customListingFields.isPublic, true)))
    .orderBy(
      asc(customListingFields.category),
      asc(customListingFields.sortOrder),
      asc(customListingFields.key),
    );
}

export async function findFeatureDefinitionApplicabilityByKeys(keys: string[]) {
  if (keys.length === 0) {
    return [];
  }

  return db
    .select({
      key: customListingFields.key,
      appliesTo: customListingFields.appliesTo,
    })
    .from(customListingFields)
    .where(inArray(customListingFields.key, keys));
}

export async function findPublicBooleanFeatureDefinitions() {
  return db
    .select({
      key: customListingFields.key,
      label: customListingFields.label,
      description: customListingFields.description,
      category: customListingFields.category,
      sortOrder: customListingFields.sortOrder,
      isFilterable: customListingFields.isFilterable,
    })
    .from(customListingFields)
    .where(
      and(eq(customListingFields.isPublic, true), eq(customListingFields.fieldType, "boolean")),
    )
    .orderBy(
      asc(customListingFields.category),
      asc(customListingFields.sortOrder),
      asc(customListingFields.key),
    );
}

export async function createDraftListing(input: { actorUserId: string }) {
  return db.transaction(async (tx) => {
    const [property] = await tx
      .insert(properties)
      .values({
        ownerUserId: input.actorUserId,
        name: "",
        street1: "",
        street2: null,
        city: "",
        province: "",
        postalCode: "",
        country: DEFAULT_PROPERTY_COUNTRY,
        neighbourhood: null,
        latitude: null,
        longitude: null,
        contactName: "",
        contactRole: null,
        contactEmail: "",
        contactPhone: "",
        createdByUserId: input.actorUserId,
        updatedByUserId: input.actorUserId,
      })
      .returning({ id: properties.id });

    if (!property) {
      throw new Error("Failed to create draft property.");
    }

    const [listing] = await tx
      .insert(listings)
      .values({
        propertyId: property.id,
        createdByUserId: input.actorUserId,
        updatedByUserId: input.actorUserId,
        title: "",
        description: null,
        status: "draft",
        unitNumber: null,
        buildingType: null,
        bedrooms: 0,
        bathrooms: 0,
        squareFeet: null,
        monthlyRentCents: 0,
        availableOn: null,
        leaseTermMonths: null,
        utilitiesIncluded: [],
        maxIncomeCents: null,
        depositInfo: null,
        applicationUrl: null,
        applicationEmail: "",
        applicationPhone: "",
        applicationInstructions: null,
        customFields: {},
        publishedAt: null,
        archivedAt: null,
      })
      .returning({ id: listings.id });

    if (!listing) {
      throw new Error("Failed to create draft listing.");
    }

    return listing;
  });
}

export async function duplicateListingGraph(input: {
  listingId: ListingIdParam;
  actorUserId: string;
  title: string;
  scope: ListingDuplicateScope;
  copyPhotos: boolean;
  customFields: ListingCustomFields;
}) {
  return db.transaction(async (tx) => {
    const [source] = await tx
      .select()
      .from(listings)
      .where(eq(listings.id, input.listingId))
      .limit(1);

    if (!source) {
      throw new Error("Failed to load listing to duplicate.");
    }

    const [sourceProperty] = await tx
      .select()
      .from(properties)
      .where(eq(properties.id, source.propertyId))
      .limit(1);

    if (!sourceProperty) {
      throw new Error("Failed to load property to duplicate.");
    }

    const plan = buildDuplicateListingPlan({
      source,
      sourceProperty,
      actorUserId: input.actorUserId,
      title: input.title,
      scope: input.scope,
      customFields: input.customFields,
    });

    const [property] = await tx
      .insert(properties)
      .values(plan.property)
      .returning({ id: properties.id });

    if (!property) {
      throw new Error("Failed to duplicate property.");
    }

    const [listing] = await tx
      .insert(listings)
      .values({ ...plan.listing, propertyId: property.id })
      .returning({ id: listings.id });

    if (!listing) {
      throw new Error("Failed to duplicate listing.");
    }

    if (input.copyPhotos) {
      // Keep bytea in Postgres; id/created_at use defaults.
      await tx.execute(sql`
        insert into listing_images (
          listing_id, uploaded_by_user_id, image_url, image_data, content_type,
          size_bytes, width, height, original_filename, alt_text, sort_order
        )
        select ${listing.id}::uuid, uploaded_by_user_id, image_url, image_data, content_type,
          size_bytes, width, height, original_filename, alt_text, sort_order
        from listing_images
        where listing_id = ${input.listingId}::uuid
      `);
    }

    return listing;
  });
}

export async function findOwnerListings(ownerUserId: string) {
  return db
    .select({
      id: listings.id,
      title: listings.title,
      status: listings.status,
      monthlyRentCents: listings.monthlyRentCents,
      bedrooms: listings.bedrooms,
      bathrooms: listings.bathrooms,
      squareFeet: listings.squareFeet,
      customFields: listings.customFields,
      unitNumber: listings.unitNumber,
      publishedAt: listings.publishedAt,
      createdAt: listings.createdAt,
      updatedAt: listings.updatedAt,
      street1: properties.street1,
      city: properties.city,
    })
    .from(listings)
    .innerJoin(properties, eq(listings.propertyId, properties.id))
    .where(eq(properties.ownerUserId, ownerUserId))
    .orderBy(desc(listings.updatedAt), desc(listings.createdAt));
}

export async function updateListingGraph(input: {
  actorUserId: string;
  listingId: ListingIdParam;
  propertyId: string;
  property: Omit<ListingRecord["property"], "id" | "ownerUserId">;
  listing: Omit<ListingRecord, "id" | "createdAt" | "updatedAt" | "property">;
  images?: NonNullable<ListingMutationInput["images"]>;
  imageAltTextBase: string;
}) {
  await db.transaction(async (tx) => {
    await tx
      .update(properties)
      .set({ ...input.property, updatedByUserId: input.actorUserId })
      .where(eq(properties.id, input.propertyId));

    await tx
      .update(listings)
      .set({ ...input.listing, updatedByUserId: input.actorUserId })
      .where(eq(listings.id, input.listingId));

    if (input.images !== undefined) {
      if (input.images.length > 0) {
        await Promise.all(
          input.images.map((image, index) =>
            tx
              .update(listingImages)
              .set({
                altText: image.caption ?? `${input.imageAltTextBase} image ${index + 1}`,
                sortOrder: index,
              })
              .where(
                and(eq(listingImages.id, image.id), eq(listingImages.listingId, input.listingId)),
              ),
          ),
        );
      }

      await tx.delete(listingImages).where(
        and(
          eq(listingImages.listingId, input.listingId),
          input.images.length > 0
            ? notInArray(
                listingImages.id,
                input.images.map((image) => image.id),
              )
            : sql`true`,
        ),
      );
    }
  });
}

export async function archiveListing(input: {
  listingId: ListingIdParam;
  publishedAt: Date | null;
  actorUserId: string;
}) {
  await db
    .update(listings)
    .set({
      status: "archived",
      archivedAt: new Date(),
      publishedAt: input.publishedAt,
      updatedByUserId: input.actorUserId,
    })
    .where(eq(listings.id, input.listingId));
}
