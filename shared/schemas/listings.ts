import { z } from "zod";
import { HEATING_TYPE_VALUES } from "@/shared/heating-type";
import {
  optionalTrimmedString,
  requiredTrimmedString,
  trimmedEmailString,
  trimmedUrlString,
} from "@/shared/schemas/string-normalizers";
import { positiveIntegerQueryParamSchema, positiveIntegerQueryParamWithMaxSchema } from "./common";

const nonEmptyString = requiredTrimmedString();
const listingStatusSchema = z.enum(["draft", "published", "archived"]);
export const LISTING_BUILDING_TYPE_VALUES = ["apartment", "house", "townhouse", "condo"] as const;
export type ListingBuildingType = (typeof LISTING_BUILDING_TYPE_VALUES)[number];
export const LISTING_BUILDING_TYPE_LABELS: Record<ListingBuildingType, string> = {
  apartment: "Apartment",
  house: "House",
  townhouse: "Townhouse",
  condo: "Condo",
};
export const LISTING_DUPLICATE_SCOPE_VALUES = ["all", "building", "unit"] as const;
export type ListingDuplicateScope = (typeof LISTING_DUPLICATE_SCOPE_VALUES)[number];
export const DEFAULT_LISTING_DUPLICATE_SCOPE: ListingDuplicateScope = "all";
export const DEFAULT_LISTING_DUPLICATE_COPY_PHOTOS = false;
export const UTILITY_INCLUDED_VALUES = ["heat", "water", "electricity", "gas", "internet"] as const;
export type UtilityIncluded = (typeof UTILITY_INCLUDED_VALUES)[number];
export const UTILITY_INCLUDED_LABELS = {
  heat: "Heat",
  water: "Water",
  electricity: "Electricity",
  gas: "Gas",
  internet: "Internet",
} satisfies Record<UtilityIncluded, string>;
const listingBuildingTypeSchema = z.enum(LISTING_BUILDING_TYPE_VALUES);
const heatingTypeSchema = z.enum(HEATING_TYPE_VALUES);
const utilityIncludedSchema = z.enum(UTILITY_INCLUDED_VALUES);
const listingLeaseTermMonthsSchema = z.number().int().positive();
// Square footage is a positive whole number when known and null when unknown.
export const listingSquareFeetSchema = z.number().int().positive();
export const nullableListingSquareFeetSchema = listingSquareFeetSchema.nullable();
const hasAtLeastOneField = (value: Record<string, unknown>) => Object.keys(value).length > 0;

export const listingIdParamSchema = z.uuid("Invalid listing id.");
export const listingParamsSchema = z.object({
  id: listingIdParamSchema,
});

export const listingQuerySchema = z.object({
  page: positiveIntegerQueryParamSchema.optional(),
  limit: positiveIntegerQueryParamWithMaxSchema(100).optional(),
  status: listingStatusSchema.optional(),
  neighbourhood: optionalTrimmedString(),
  bedrooms: z
    .string()
    .regex(/^\d+\+?$/)
    .optional(),
  bathrooms: z
    .string()
    .regex(/^\d+\+?$/)
    .optional(),
  location: optionalTrimmedString(),
  minPrice: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/)
    .optional(),
  maxPrice: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/)
    .optional(),
  moveInDate: optionalTrimmedString(),
  sort: z.enum(["newest", "oldest", "price_asc", "price_desc"]).optional(),
  features: z.union([z.string(), z.array(z.string())]).optional(),
});

export const listingFeatureSchema = z.object({
  id: z.string().optional(),
  name: nonEmptyString,
  description: nonEmptyString,
});

const listingEditorFeatureSchema = z.object({
  isAccessibilityFeature: z.boolean(),
  category: z.string(),
  id: nonEmptyString,
  name: nonEmptyString,
  description: nonEmptyString,
});

export const listingFeatureCategorySchema = z.object({
  categoryName: nonEmptyString,
  features: z.array(listingFeatureSchema.extend({ isAccessibilityFeature: z.boolean() })),
});

export const listingImageSchema = z.object({
  url: trimmedUrlString("Invalid listing image URL."),
  caption: nonEmptyString,
});

export const listingUploadedImageInputSchema = z.object({
  id: z.uuid("Invalid uploaded image id."),
  caption: optionalTrimmedString(),
});

const listingEditorImageSchema = z.object({
  id: listingIdParamSchema,
  url: z.string(),
  caption: z.string(),
});

const listingImageUrlSchema = trimmedUrlString("Invalid image URL.");

const listingDetailsAddressSchema = z.object({
  street1: nonEmptyString,
  street2: nonEmptyString.optional(),
  city: nonEmptyString,
  province: nonEmptyString,
  postalCode: nonEmptyString,
});
const listingContactSchema = z.object({
  name: nonEmptyString,
  role: nonEmptyString.optional(),
  email: trimmedEmailString("Invalid contact email."),
  phone: nonEmptyString,
});

const listingContactMutationSchema = listingContactSchema.extend({
  role: nonEmptyString.nullish(),
});

export const listingDetailsSchema = z.object({
  id: listingIdParamSchema,
  title: nonEmptyString.optional(),
  editUrl: z.string().optional(),
  unitNumber: nonEmptyString.optional(),
  price: z.number().min(0),
  description: nonEmptyString.optional(),
  buildingType: listingBuildingTypeSchema.optional(),
  leaseTermMonths: listingLeaseTermMonthsSchema.optional(),
  availableOn: z.iso.date().optional(),
  address: listingDetailsAddressSchema,
  beds: z.number().int().min(0),
  baths: z.number().min(0),
  sqft: nullableListingSquareFeetSchema,
  /** The building's geocoded position, when it has one. */
  lat: z.number().optional(),
  lng: z.number().optional(),
  heatingType: heatingTypeSchema.optional(),
  utilitiesIncluded: z.array(utilityIncludedSchema).optional(),
  depositInfo: optionalTrimmedString(),
  accessibilityFeatures: z.array(listingFeatureSchema).optional(),
  images: z.array(listingImageSchema),
  timeAgo: nonEmptyString,
  features: z.array(listingFeatureCategorySchema),
  contact: listingContactSchema.optional(),
  applicationUrl: z.httpUrl({ normalize: true }).optional(),
  applicationEmail: trimmedEmailString("Invalid application email.").optional(),
  applicationPhone: nonEmptyString.optional(),
  applicationInstructions: nonEmptyString.optional(),
});

export const listingSummarySchema = z.object({
  id: listingIdParamSchema,
  title: nonEmptyString.optional(),
  price: z.number().min(0),
  address: nonEmptyString,
  city: nonEmptyString,
  beds: z.number().int().min(0),
  baths: z.number().min(0),
  sqft: nullableListingSquareFeetSchema,
  accessibilityFeatures: z.array(listingFeatureSchema).optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  imageUrl: listingImageUrlSchema.optional(),
  photoCount: z.number().int().min(0),
  /** The move-in date, as on the detail page. */
  availableOn: z.iso.date().optional(),
  timeAgo: nonEmptyString,
});

const listingAddressSchema = z.object({
  street: nonEmptyString,
  street2: nonEmptyString.optional(),
  city: nonEmptyString,
  province: nonEmptyString,
  postalCode: nonEmptyString,
  neighbourhood: nonEmptyString.optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

const listingUnitSchema = z.object({
  bedrooms: z.number().int().min(0),
  bathrooms: z.number().min(0),
  sqft: listingSquareFeetSchema.optional(),
  rent: z.number().int().min(0),
  availableDate: z.iso.date().optional(),
});

const nullableListingDescriptionSchema = z.union([nonEmptyString, z.null()]);
const nullableListingStreet2Schema = z.union([nonEmptyString, z.null()]);
const nullableListingAvailableDateSchema = z.union([z.iso.date(), z.null()]);
const listingAddressMutationSchema = listingAddressSchema.extend({
  street2: nullableListingStreet2Schema.optional(),
  neighbourhood: z.union([nonEmptyString, z.null()]).optional(),
  latitude: z.union([z.number().min(-90).max(90), z.null()]).optional(),
  longitude: z.union([z.number().min(-180).max(180), z.null()]).optional(),
});
const listingUnitMutationSchema = listingUnitSchema.extend({
  sqft: nullableListingSquareFeetSchema.optional(),
  availableDate: nullableListingAvailableDateSchema.optional(),
});
const listingAddressReplacementSchema = listingAddressMutationSchema.extend({
  street2: nullableListingStreet2Schema,
});
const listingUnitReplacementSchema = listingUnitMutationSchema.extend({
  sqft: nullableListingSquareFeetSchema,
  availableDate: nullableListingAvailableDateSchema,
});

const listingPaginationSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});
const listingAddressPatchSchema = listingAddressMutationSchema
  .partial()
  .refine(hasAtLeastOneField, {
    message: "Address update must include at least one field.",
  });
const listingContactPatchSchema = listingContactMutationSchema
  .partial()
  .refine(hasAtLeastOneField, {
    message: "Contact update must include at least one field.",
  });
const listingUnitPatchSchema = listingUnitMutationSchema.partial().refine(hasAtLeastOneField, {
  message: "Unit update must include at least one field.",
});

const patchListingBasePayloadSchema = z.object({
  title: nonEmptyString.optional(),
  name: nonEmptyString.optional(),
  description: nullableListingDescriptionSchema.optional(),
  address: listingAddressPatchSchema.optional(),
  unit: listingUnitPatchSchema.optional(),
  accessibilityFeatureIds: z.array(nonEmptyString).optional(),
  images: z.array(listingUploadedImageInputSchema).optional(),
  contact: listingContactPatchSchema.optional(),
  status: listingStatusSchema.optional(),
  unitNumber: z.union([nonEmptyString, z.null()]).optional(),
  buildingType: listingBuildingTypeSchema.optional(),
  leaseTermMonths: listingLeaseTermMonthsSchema.optional(),
  heatingType: heatingTypeSchema.nullable().optional(),
  utilitiesIncluded: z.array(utilityIncludedSchema).optional(),
  depositInfo: z.union([nonEmptyString, z.null()]).optional(),
  applicationUrl: z.union([z.httpUrl({ normalize: true }), z.null()]).optional(),
  applicationEmail: trimmedEmailString("Invalid application email.").nullable().optional(),
  applicationPhone: nonEmptyString.nullable().optional(),
  applicationInstructions: nonEmptyString.nullable().optional(),
});
const patchListingPayloadSchema = patchListingBasePayloadSchema.refine(
  (value) => hasAtLeastOneField(value),
  {
    message: "At least one field is required.",
  },
);
const listingIdDataSchema = z.object({
  id: listingIdParamSchema,
});

export const replaceListingSchema = z.object({
  title: nonEmptyString,
  name: nonEmptyString,
  description: nullableListingDescriptionSchema,
  address: listingAddressReplacementSchema,
  unit: listingUnitReplacementSchema,
  accessibilityFeatureIds: z.array(nonEmptyString),
  applicationUrl: z.union([z.httpUrl({ normalize: true }), z.null()]),
  applicationEmail: trimmedEmailString("Invalid application email.").nullable().optional(),
  applicationPhone: nonEmptyString.nullable().optional(),
  applicationInstructions: nonEmptyString.nullable().optional(),
  images: z.array(listingUploadedImageInputSchema),
  contact: listingContactMutationSchema,
  status: listingStatusSchema,
  unitNumber: z.union([nonEmptyString, z.null()]),
  buildingType: listingBuildingTypeSchema,
  leaseTermMonths: listingLeaseTermMonthsSchema,
  heatingType: heatingTypeSchema.nullable(),
  utilitiesIncluded: z.array(utilityIncludedSchema),
  depositInfo: z.union([nonEmptyString, z.null()]),
});

export const patchListingSchema = patchListingPayloadSchema;

const listingEditorDataSchema = z.object({
  title: z.string(),
  description: z.string().optional(),
  buildingType: z.union([listingBuildingTypeSchema, z.literal("")]),
  bedrooms: z.number().min(0),
  bathrooms: z.number().min(0),
  squareFeet: nullableListingSquareFeetSchema,
  monthlyRentCents: z.number().min(0),
  leaseTerm: listingLeaseTermMonthsSchema.optional(),
  heatingType: heatingTypeSchema.optional(),
  utilitiesIncluded: z.array(utilityIncludedSchema),
  depositInfo: z.string().optional(),
  images: z.array(listingEditorImageSchema),
  availableOn: z.iso.date().optional(),
  status: listingStatusSchema,
  unitNumber: z.string().optional(),
  name: z.string(),
  street1: z.string(),
  street2: z.string().optional(),
  city: z.string(),
  province: z.string(),
  postalCode: z.string(),
  contactName: z.string(),
  contactRole: z.string().optional(),
  contactEmail: z.string(),
  contactPhone: z.string(),
  applicationUrl: z.httpUrl({ normalize: true }).optional(),
  applicationEmail: trimmedEmailString("Invalid application email.").optional(),
  applicationPhone: nonEmptyString.optional(),
  applicationInstructions: nonEmptyString.optional(),
  customFeatures: z.array(listingEditorFeatureSchema),
});

export const listingListResponseSchema = z.object({
  data: z.array(listingSummarySchema),
  pagination: listingPaginationSchema,
});

export const listingByIdResponseSchema = z.object({
  data: listingDetailsSchema,
});

export const listingEditorResponseSchema = z.object({
  data: listingEditorDataSchema.extend({
    id: listingIdParamSchema,
  }),
});

export const createDraftListingResponseSchema = z.object({
  message: z.string(),
  data: listingIdDataSchema,
});

export const duplicateListingSchema = z.object({
  scope: z.enum(LISTING_DUPLICATE_SCOPE_VALUES),
  copyPhotos: z.boolean(),
});

export const duplicateListingResponseSchema = z.object({
  message: z.string(),
  data: listingIdDataSchema,
});

export const replaceListingResponseSchema = z.object({
  message: z.string(),
  data: listingIdDataSchema.and(replaceListingSchema),
});

export const patchListingResponseSchema = z.object({
  message: z.string(),
  data: listingIdDataSchema.and(patchListingSchema),
});

export const archiveListingResponseSchema = z.object({
  message: z.string(),
  data: listingIdDataSchema,
});

export type ListingIdParam = z.infer<typeof listingIdParamSchema>;
export type ListingParams = z.infer<typeof listingParamsSchema>;
export type ListingQuery = z.infer<typeof listingQuerySchema>;
export type ListingDetails = z.infer<typeof listingDetailsSchema>;
export type ListingSummary = z.infer<typeof listingSummarySchema>;
export type ListingListResponse = z.infer<typeof listingListResponseSchema>;
export type ListingByIdResponse = z.infer<typeof listingByIdResponseSchema>;
export type ListingEditorData = z.infer<typeof listingEditorDataSchema>;
export type ListingEditorResponse = z.infer<typeof listingEditorResponseSchema>;
export type ReplaceListingInput = z.infer<typeof replaceListingSchema>;
export type PatchListingInput = z.infer<typeof patchListingSchema>;
export type ListingMutationInput = ReplaceListingInput | PatchListingInput;
export type CreateDraftListingResponse = z.infer<typeof createDraftListingResponseSchema>;
export type DuplicateListingInput = z.infer<typeof duplicateListingSchema>;
export type DuplicateListingResponse = z.infer<typeof duplicateListingResponseSchema>;
export type ReplaceListingResponse = z.infer<typeof replaceListingResponseSchema>;
export type PatchListingResponse = z.infer<typeof patchListingResponseSchema>;
export type ArchiveListingResponse = z.infer<typeof archiveListingResponseSchema>;
