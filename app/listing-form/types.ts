import { z } from "zod";
import { HEATING_TYPE_VALUES } from "@/shared/heating-type";
import type { Control, UseFormReturn } from "react-hook-form";
import {
  optionalTrimmedStringToUndefined,
  requiredTrimmedString,
  trimmedEmailString,
  trimmedAbsoluteOrRootRelativeUrlString,
} from "@/shared/schemas/string-normalizers";
import {
  LISTING_BUILDING_TYPE_VALUES,
  listingSquareFeetSchema,
  UTILITY_INCLUDED_VALUES,
} from "@/shared/schemas/listings";

export const listingImageSchema = z.object({
  id: z.uuid("Invalid uploaded image id"),
  url: trimmedAbsoluteOrRootRelativeUrlString("Image URL is invalid"),
  caption: z.string().trim(),
});

export const listingCustomFeatureSchema = z.object({
  isAccessibilityFeature: z.boolean(),
  category: requiredTrimmedString("Feature category is required"),
  id: requiredTrimmedString("Feature id is required"),
  name: requiredTrimmedString("Feature name is required"),
  description: requiredTrimmedString("Feature description is required"),
});

const applicationUrlSchema = z.string().trim().pipe(z.httpUrl());

export const listingFormSchema = z.object({
  title: requiredTrimmedString("Title is required"),
  description: optionalTrimmedStringToUndefined(),
  buildingType: z.enum(LISTING_BUILDING_TYPE_VALUES),
  bedrooms: z.number({ message: "Bedrooms are required" }).min(0, "Invalid number of bedrooms"),
  bathrooms: z.number({ message: "Bathrooms are required" }).min(0, "Invalid number of bathrooms"),
  // An empty optional number is null in the form; parsed data uses undefined for "not set".
  squareFeet: z
    .number()
    .refine(
      (value) => listingSquareFeetSchema.safeParse(value).success,
      "Square footage must be a whole number greater than 0",
    )
    .nullish()
    .transform((value) => value ?? undefined),
  monthlyRentCents: z.number({ message: "Rent is required" }).min(0, "Rent cannot be negative"),
  leaseTerm: z.number({ message: "Lease term is required" }).int().positive(),
  depositInfo: optionalTrimmedStringToUndefined(),
  heatingType: z
    .union([z.enum(HEATING_TYPE_VALUES), z.literal("")])
    .transform((value) => (value === "" ? undefined : value))
    .optional(),
  utilitiesIncluded: z.array(z.enum(UTILITY_INCLUDED_VALUES)).default([]),
  images: z.array(listingImageSchema).default([]),
  availableOn: optionalTrimmedStringToUndefined(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  unitNumber: optionalTrimmedStringToUndefined(),

  name: requiredTrimmedString("Property name is required"),
  street1: requiredTrimmedString("Street address is required"),
  street2: optionalTrimmedStringToUndefined(),
  city: requiredTrimmedString("City is required"),
  province: requiredTrimmedString("Province is required"),
  postalCode: requiredTrimmedString("Postal code is required"),
  contactName: requiredTrimmedString("Contact name is required"),
  contactRole: optionalTrimmedStringToUndefined(),
  contactEmail: requiredTrimmedString("Contact email is required")
    .toLowerCase()
    .pipe(z.email("Invalid email")),
  contactPhone: requiredTrimmedString("Contact phone is required"),
  applicationUrl: z
    .string()
    .trim()
    .transform((value) => (value === "" ? undefined : value))
    .pipe(applicationUrlSchema.optional())
    .optional(),

  applicationEmail: optionalTrimmedStringToUndefined().pipe(
    trimmedEmailString("Invalid application email").optional(),
  ),
  applicationPhone: optionalTrimmedStringToUndefined(),
  applicationInstructions: optionalTrimmedStringToUndefined(),

  customFeatures: z.array(listingCustomFeatureSchema).default([]),
});

type ListingFormSchemaInput = z.input<typeof listingFormSchema>;
// An empty number field holds null (not undefined, which react-hook-form would replace with
// the loaded value). The schema still requires the required ones when the form is submitted.
export type ListingFormInput = Omit<
  ListingFormSchemaInput,
  "buildingType" | "leaseTerm" | "bedrooms" | "bathrooms" | "monthlyRentCents"
> & {
  buildingType: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  monthlyRentCents?: number | null;
  leaseTerm?: number | null;
};
export type ListingFormData = z.output<typeof listingFormSchema>;
export type ListingFormImage = z.output<typeof listingImageSchema>;
export type ListingFormContext = Record<string, never>;
export type ListingFormControl = Control<ListingFormInput, ListingFormContext, ListingFormData>;
export type ListingFormMethods = UseFormReturn<
  ListingFormInput,
  ListingFormContext,
  ListingFormData
>;

export const CREATE_FORM_DEFAULTS: ListingFormInput = {
  title: "",
  description: "",
  buildingType: "",
  bedrooms: null,
  bathrooms: null,
  squareFeet: null,
  monthlyRentCents: null,
  leaseTerm: null,
  depositInfo: undefined,
  heatingType: undefined,
  utilitiesIncluded: [],
  images: [],
  availableOn: undefined,
  status: "draft",
  unitNumber: undefined,
  name: "",
  street1: "",
  street2: "",
  city: "",
  province: "",
  postalCode: "",
  contactName: "",
  contactRole: undefined,
  contactEmail: "",
  contactPhone: "",
  applicationUrl: undefined,
  applicationEmail: undefined,
  applicationPhone: undefined,
  applicationInstructions: undefined,
  customFeatures: [],
};
