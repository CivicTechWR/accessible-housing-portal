import { sql, type SQL } from "drizzle-orm";
import { HEATING_TYPE_VALUES } from "../shared/heating-type.ts";
import {
  boolean,
  check,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { ResendOperationalEventType } from "../lib/email-delivery/outcome.ts";

export const userRoleEnum = pgEnum("user_role", ["admin", "partner", "user"]);
export const userStatusEnum = pgEnum("user_status", [
  "invited",
  "active",
  "suspended",
  "deactivated",
]);
export const agreementDocumentEnum = pgEnum("agreement_document", [
  "community_agreement",
  "privacy_notice",
]);
export const listingStatusEnum = pgEnum("listing_status", ["draft", "published", "archived"]);
export const listingBuildingTypeEnum = pgEnum("listing_building_type", [
  "apartment",
  "house",
  "townhouse",
  "condo",
]);
export const heatingTypeEnum = pgEnum("heating_type", HEATING_TYPE_VALUES);
export const utilityIncludedEnum = pgEnum("utility_included", [
  "heat",
  "water",
  "electricity",
  "gas",
  "internet",
]);
export const emailDeliveryTypeEnum = pgEnum("email_delivery_type", [
  "account_invite",
  "password_reset",
  "account_welcome",
]);
export const emailDeliveryOutcomeEnum = pgEnum("email_delivery_outcome", [
  "queued",
  "sent",
  "delivered",
  "delivery_delayed",
  "bounced",
  "complained",
  "failed",
  "suppressed",
]);
export const resendWebhookProcessingStatusEnum = pgEnum("resend_webhook_processing_status", [
  "pending",
  "processed",
  "unmatched",
  "failed",
]);
export const customListingFieldTypeEnum = pgEnum("listing_field_type", [
  "boolean",
  "number",
  "text",
  "select",
  "multi_select",
  "date",
]);
export const customListingFieldApplicabilityEnum = pgEnum("listing_field_applicability", [
  "building",
  "unit",
]);

export type SavedSearchFilters = {
  bathrooms?: number | null;
  bedrooms?: number | null;
  features?: string[] | null;
  location?: string | null;
  maxPrice?: number | null;
  minPrice?: number | null;
  moveInDate?: string | null;
  sort?: "newest" | "price_asc" | "price_desc" | null;
  /** Allow additional keys for admin-configured custom listing fields. */
  [key: string]: unknown;
};

export type CustomListingFieldOption = {
  label: string;
  value: string;
};

export type ListingCustomFieldValue =
  | boolean
  | number
  | string
  | null
  | ListingCustomFieldValue[]
  | { [key: string]: ListingCustomFieldValue };
export type ListingCustomFields = Record<string, ListingCustomFieldValue>;
export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type UserStatus = (typeof userStatusEnum.enumValues)[number];
export type AgreementDocument = (typeof agreementDocumentEnum.enumValues)[number];
export type ListingStatus = (typeof listingStatusEnum.enumValues)[number];
export type ListingBuildingType = (typeof listingBuildingTypeEnum.enumValues)[number];
export type UtilityIncluded = (typeof utilityIncludedEnum.enumValues)[number];
export type CustomListingFieldApplicability =
  (typeof customListingFieldApplicabilityEnum.enumValues)[number];
export type EmailDeliveryType = (typeof emailDeliveryTypeEnum.enumValues)[number];
export type EmailDeliveryOutcome = (typeof emailDeliveryOutcomeEnum.enumValues)[number];

const byteaBuffer = customType<{ data: Buffer; driverData: Uint8Array }>({
  dataType() {
    return "bytea";
  },
  toDriver(value) {
    return value;
  },
  fromDriver(value) {
    return Buffer.from(value);
  },
});

export function lower(email: AnyPgColumn): SQL {
  return sql`lower(${email})`;
}

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    fullName: text("full_name").notNull(),
    organization: text("organization"),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    role: userRoleEnum("role").notNull(),
    status: userStatusEnum("status").notNull(),
    inviteAcceptedAt: timestamp("invite_accepted_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(lower(table.email)),
    index("users_role_idx").on(table.role),
    index("users_status_idx").on(table.status),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    token: text("token").notNull().unique(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    password: text("password"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("accounts_user_id_idx").on(table.userId),
    uniqueIndex("accounts_provider_identity_unique").on(table.providerId, table.accountId),
  ],
);

export const verifications = pgTable(
  "verifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

export const twoFactors = pgTable(
  "two_factors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
  },
  (table) => [index("two_factors_user_id_idx").on(table.userId)],
);

export const passkeys = pgTable(
  "passkeys",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name"),
    publicKey: text("public_key").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    credentialID: text("credential_id").notNull().unique(),
    counter: integer("counter").notNull(),
    deviceType: text("device_type").notNull(),
    backedUp: boolean("backed_up").notNull(),
    transports: text("transports"),
    createdAt: timestamp("created_at", { withTimezone: true }),
    aaguid: text("aaguid"),
  },
  (table) => [index("passkeys_user_id_idx").on(table.userId)],
);

export const authRateLimits = pgTable("auth_rate_limits", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: doublePrecision("last_request").notNull(),
});

export const userInvites = pgTable(
  "user_invites",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    tokenHash: text("token_hash").notNull(),
    // The invitation link, encrypted under EMAIL_JOB_SECRET. The admin copy-link action and
    // bounce retries read it until the invitation expires.
    sealedUrl: text("sealed_url"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    // Records when the email provider accepted the send request,
    // not confirmed delivery to the recipient's mail server.
    sentAt: timestamp("sent_at", { withTimezone: true }),
    // Invite email lifecycle: emailQueuedAt is set when an email job is
    // enqueued (null = no email requested, the invite URL is shared
    // manually); the worker then sets sentAt on provider submission, or
    // emailFailedAt when the job permanently fails (dead-letters).
    emailQueuedAt: timestamp("email_queued_at", { withTimezone: true }),
    emailFailedAt: timestamp("email_failed_at", { withTimezone: true }),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("user_invites_token_hash_unique").on(table.tokenHash),
    index("user_invites_user_id_idx").on(table.userId),
    index("user_invites_email_idx").on(table.email),
    index("user_invites_created_by_user_id_idx").on(table.createdByUserId),
  ],
);

// Append-only. Accepting a new version of a document adds a row and leaves the old one in place.
export const userAgreementAcceptances = pgTable(
  "user_agreement_acceptances",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    document: agreementDocumentEnum("document").notNull(),
    version: text("version").notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      columns: [table.userId, table.document, table.version],
      name: "user_agreement_acceptances_pk",
    }),
  ],
);

export const emailDeliveries = pgTable(
  "email_deliveries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    emailType: emailDeliveryTypeEnum("email_type").notNull(),
    sourceEntityId: uuid("source_entity_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("email_deliveries_email_type_source_entity_id_unique").on(
      table.emailType,
      table.sourceEntityId,
    ),
  ],
);

export const emailDeliveryAttempts = pgTable(
  "email_delivery_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    deliveryId: uuid("delivery_id")
      .notNull()
      .references(() => emailDeliveries.id, { onDelete: "cascade" }),
    attemptNumber: integer("attempt_number").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    // Encrypted welcome message, kept stable while its idempotency key is reused.
    sealedPayload: text("sealed_payload"),
    queueJobId: uuid("queue_job_id"),
    providerEmailId: text("provider_email_id"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    outcome: emailDeliveryOutcomeEnum("outcome").notNull().default("queued"),
    outcomeAt: timestamp("outcome_at", { withTimezone: true }),
    // JSON of short provider codes, plus the worker's skipReason. Never an invite URL, a reset
    // token, a recipient address, provider message text or an email body. Read it with
    // parseOutcomeDetail.
    outcomeDetail: text("outcome_detail"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("email_delivery_attempts_delivery_id_attempt_number_unique").on(
      table.deliveryId,
      table.attemptNumber,
    ),
    uniqueIndex("email_delivery_attempts_idempotency_key_unique").on(table.idempotencyKey),
    uniqueIndex("email_delivery_attempts_provider_email_id_unique").on(table.providerEmailId),
  ],
);

/**
 * Privacy-minimized receipt ledger for verified Resend webhooks.
 * The raw provider payload is deliberately not retained. Reconciliation applies each row
 * to its emailDeliveryAttempts row and records the result in processingStatus,
 * deliveryAttemptId and processedAt.
 */
export const resendWebhookEvents = pgTable(
  "resend_webhook_events",
  {
    svixId: text("svix_id").primaryKey(),
    eventType: text("event_type").$type<ResendOperationalEventType>().notNull(),
    providerEmailId: text("provider_email_id").notNull(),
    eventCreatedAt: timestamp("event_created_at", { withTimezone: true }).notNull(),
    webhookReceivedAt: timestamp("webhook_received_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deliveryAttemptId: uuid("delivery_attempt_id").references(() => emailDeliveryAttempts.id, {
      onDelete: "set null",
    }),
    emailTypeTag: text("email_type_tag"),
    deliveryIdTag: text("delivery_id_tag"),
    attemptIdTag: text("attempt_id_tag"),
    /** Bounce and code fields hold short provider codes only, never free-form messages. */
    bounceType: text("bounce_type"),
    bounceSubtype: text("bounce_subtype"),
    failureReason: text("failure_reason"),
    suppressionType: text("suppression_type"),
    processingStatus: resendWebhookProcessingStatusEnum("processing_status")
      .notNull()
      .default("pending"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (table) => [
    index("resend_webhook_events_provider_email_id_idx").on(table.providerEmailId),
    index("resend_webhook_events_received_at_idx").on(table.webhookReceivedAt),
  ],
);

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    street1: text("street_1").notNull(),
    street2: text("street_2"),
    city: text("city").notNull(),
    province: text("province").notNull(),
    postalCode: text("postal_code").notNull(),
    country: text("country").notNull(),
    neighbourhood: text("neighbourhood"),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    contactName: text("contact_name"),
    contactRole: text("contact_role"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    updatedByUserId: uuid("updated_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("properties_owner_user_id_idx").on(table.ownerUserId),
    index("properties_city_idx").on(table.city),
  ],
);

export const listings = pgTable(
  "listings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "restrict" }),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    updatedByUserId: uuid("updated_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    description: text("description"),
    status: listingStatusEnum("status").notNull(),
    unitNumber: text("unit_number"),
    buildingType: listingBuildingTypeEnum("building_type"),
    bedrooms: integer("bedrooms").notNull(),
    bathrooms: doublePrecision("bathrooms").notNull(),
    squareFeet: integer("square_feet"),
    monthlyRentCents: integer("monthly_rent_cents").notNull(),
    availableOn: date("available_on"),
    leaseTermMonths: integer("lease_term_months"),
    depositInfo: text("deposit_info"),
    heatingType: heatingTypeEnum("heating_type"),
    utilitiesIncluded: utilityIncludedEnum("utilities_included")
      .array()
      .notNull()
      .default(sql`'{}'::utility_included[]`),
    maxIncomeCents: integer("max_income_cents"),
    applicationUrl: text("application_url"),
    applicationEmail: text("application_email"),
    applicationPhone: text("application_phone"),
    applicationInstructions: text("application_instructions"),
    // Features an admin configures in listing_field_definitions. A field that is searched,
    // sorted, joined or constrained gets its own column instead.
    customFields: jsonb("custom_fields")
      .$type<ListingCustomFields>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("listings_property_id_idx").on(table.propertyId),
    index("listings_status_published_at_idx").on(table.status, table.publishedAt),
    index("listings_monthly_rent_cents_idx").on(table.monthlyRentCents),
    index("listings_bedrooms_bathrooms_idx").on(table.bedrooms, table.bathrooms),
    index("listings_available_on_idx").on(table.availableOn),
    index("listings_custom_fields_gin_idx").using("gin", table.customFields),
    check("listings_square_feet_positive", sql`${table.squareFeet} > 0`),
  ],
);

export const listingImages = pgTable(
  "listing_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    uploadedByUserId: uuid("uploaded_by_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    imageUrl: text("image_url"),
    imageData: byteaBuffer("image_data"),
    contentType: text("content_type"),
    sizeBytes: integer("size_bytes"),
    width: integer("width"),
    height: integer("height"),
    originalFilename: text("original_filename"),
    altText: text("alt_text"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("listing_images_listing_id_idx").on(table.listingId),
    index("listing_images_uploaded_by_user_id_idx").on(table.uploadedByUserId),
  ],
);

export const savedListings = pgTable(
  "saved_listings",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    listingId: uuid("listing_id")
      .notNull()
      .references(() => listings.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.listingId], name: "saved_listings_pk" }),
    index("saved_listings_user_id_idx").on(table.userId),
    index("saved_listings_listing_id_idx").on(table.listingId),
  ],
);

export const savedSearches = pgTable(
  "saved_searches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    filters: jsonb("filters").$type<SavedSearchFilters>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("saved_searches_user_id_idx").on(table.userId)],
);

export const customListingFields = pgTable(
  "listing_field_definitions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: text("key").notNull(),
    label: text("label").notNull(),
    description: text("description"),
    fieldType: customListingFieldTypeEnum("field_type").notNull(),
    category: text("category").notNull(),
    appliesTo: customListingFieldApplicabilityEnum("applies_to").notNull(),
    helpText: text("help_text"),
    placeholder: text("placeholder"),
    isPublic: boolean("is_public").notNull(),
    isFilterable: boolean("is_filterable").notNull(),
    isRequired: boolean("is_required").notNull(),
    sortOrder: integer("sort_order").notNull(),
    options: jsonb("options").$type<CustomListingFieldOption[]>(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedByUserId: uuid("updated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("listing_field_definitions_key_unique").on(table.key),
    index("listing_field_definitions_category_idx").on(table.category),
    index("listing_field_definitions_sort_order_idx").on(table.sortOrder),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserInvite = typeof userInvites.$inferSelect;
export type NewUserInvite = typeof userInvites.$inferInsert;
export type EmailDelivery = typeof emailDeliveries.$inferSelect;
export type NewEmailDelivery = typeof emailDeliveries.$inferInsert;
export type EmailDeliveryAttempt = typeof emailDeliveryAttempts.$inferSelect;
export type NewEmailDeliveryAttempt = typeof emailDeliveryAttempts.$inferInsert;
export type Property = typeof properties.$inferSelect;
export type NewProperty = typeof properties.$inferInsert;
export type Listing = typeof listings.$inferSelect;
export type NewListing = typeof listings.$inferInsert;
export type ListingImage = typeof listingImages.$inferSelect;
export type NewListingImage = typeof listingImages.$inferInsert;
export type SavedListing = typeof savedListings.$inferSelect;
export type NewSavedListing = typeof savedListings.$inferInsert;
export type SavedSearch = typeof savedSearches.$inferSelect;
export type NewSavedSearch = typeof savedSearches.$inferInsert;
export type CustomListingField = typeof customListingFields.$inferSelect;
export type NewCustomListingField = typeof customListingFields.$inferInsert;
