# Listings

This guide covers the listing search experience, listing detail pages, authoring workflow, draft autosave, images, and custom listing fields.

## Main Files

| Area                | Files                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Listing search page | `app/listings/page.tsx`, `app/listings/listings.tsx`, `app/listings/query.ts`, `app/listings/data.ts`                                      |
| Listing detail page | `app/listings/[id]/page.tsx`, `components/listing-details/ListingDetails.tsx`                                                              |
| Listing authoring   | `app/(listing-author)/listing-form/*`, `app/listing-form/*`, `components/listing-form-*`                                                   |
| My listings         | `app/(listing-author)/my-listings/page.tsx`, `app/my-listings/MyListingsClient.tsx`                                                        |
| Listing services    | `lib/listings/listing.service.ts`, `lib/listings/listing.repository.ts`, `lib/listings/listing.specifications.ts`, `lib/listings/store.ts` |
| Listing API         | `app/api/listings/*`, `app/api/listing-drafts/*`, `app/api/image-uploads/*`                                                                |
| Listing schemas     | `shared/schemas/listings.ts`                                                                                                               |
| Listing policies    | `lib/policies/listing-policy.ts`                                                                                                           |

## Listing Search Flow

Listing pages and `/api/listings` routes require an active session through `proxy.ts`. Published listings are visible to signed-in users; draft and archived listing visibility is role-limited in the listing policy.

`app/listings/page.tsx` is a Server Component. It:

1. Resolves `searchParams`.
2. Parses query values with `getListingsQueryFromSearchParams`.
3. Calls `connection()` so the route renders with request-time data.
4. Fetches initial listing results through `getListingsService`.
5. Fetches dynamic filter groups through `getListingsDashboardData`.
6. Passes initial data into the `ListingsDashboard` Client Component.

`ListingsDashboard` handles filter controls, map/list display mode, mobile filter state, and client refetches through `useListingsQuery`.

## Query Parameters

Listing search accepts these query parameters through `listingQuerySchema`:

| Query           | Meaning                                                                           |
| --------------- | --------------------------------------------------------------------------------- |
| `page`          | Positive integer page number.                                                     |
| `limit`         | Positive integer page size, capped at 100.                                        |
| `status`        | `draft`, `published`, or `archived`. Draft/archived access is role-limited.       |
| `neighbourhood` | Case-insensitive neighbourhood match.                                             |
| `bedrooms`      | Exact count or count plus `+`, such as `2` or `2+`.                               |
| `bathrooms`     | Exact count or count plus `+`, such as `1` or `1+`.                               |
| `location`      | Search string across listing title, description, property name, street, and city. |
| `minPrice`      | Minimum rent in dollars.                                                          |
| `maxPrice`      | Maximum rent in dollars.                                                          |
| `moveInDate`    | ISO-like date string; filters listings available on or before the date.           |
| `sort`          | `newest`, `oldest`, `price_asc`, or `price_desc`.                                 |
| `features`      | One or more dynamic feature keys from public, filterable boolean custom fields.   |

The service defaults to published listing visibility unless the actor is allowed to view drafts or archived listings.

## Visibility Rules

Listing visibility is centralized in `lib/policies/listing-policy.ts`.

- Active signed-in users can read published listings through the protected listing routes.
- Anonymous users cannot read draft or archived listings.
- Admins can read and edit all listings.
- Partners can read/edit their own listings.
- Partners can list their own draft and archived listings.
- Non-admin/non-partner users cannot write listings.

Services intentionally return `not_found` for some inaccessible listing reads so private listings are not exposed by ID probing.

## Listing Search Implementation

`getListingsService` composes Drizzle specifications from `lib/listings/listing.specifications.ts`:

- status
- owner
- neighbourhood
- bedroom and bathroom counts
- min/max rent
- text search
- available-by date
- selected dynamic feature definitions

`findListingSummaries` joins listings to properties, applies pagination and ordering, and loads image rows for the result set.

## Dynamic Filters

Filter options come from `listing_field_definitions` records where:

- `is_public = true`
- `is_filterable = true`
- `field_type = "boolean"`

`getListingsDashboardData` maps those records into `DynamicFilterGroup` values consumed by the filter accordion.

Filtering by dynamic feature checks:

- canonical boolean custom fields where `custom_fields[definition.key]` is `true`

## Listing Details

`getListingByIdService` loads a listing by ID, checks `canReadListing`, loads images, resolves display features, and returns `ListingDetails`.

Details include:

- title, price, address, beds/baths/square footage (`sqft` is `null` when unknown, and the details, cards, and form preview leave the measurement out)
- display accessibility features
- image URLs
- relative time
- grouped feature categories
- optional deposit information in the rental details card
- general contact information (name, optional contact role, email, and phone) when any of it is present
- a "Contact and applications" card with an Apply button in its header and a notice that applications happen outside the portal
- shared contact and application methods shown once; distinct application methods appear in a separate group
- optional "Additional application information" attributed to the housing lister, preserving line breaks
- a direct-contact instruction when general contact details exist but no application URL, email, or phone is set
- a check-back-later message when neither contact nor application details are available
- `editUrl` for the owning user

The Apply button opens a confirmation dialog before navigating the browser to the external application URL. Application email, phone, and additional information display independently of general contact information. Email comparison ignores case, and phone comparison ignores spaces, parentheses, dots, and hyphens. A partially shared contact method is labelled "Also for applications". The additional-information section is omitted when its field is empty.

The listing form's optional "How to apply" fields persist through draft autosave and full saves, reload in the editor, and appear in the live details preview. Changing general contact information does not overwrite application contacts. Clearing an application field removes its saved value. An incomplete application email is skipped during autosave and must be corrected or cleared before publishing.

## Authoring Workflow

The authoring routes live under the `(listing-author)` route group and are available at:

- `/listing-form`
- `/listing-form/:id`
- `/my-listings`

`app/(listing-author)/layout.tsx` requires an active `admin` or `partner` account.

The form uses:

- React Hook Form
- `listingFormSchema` in `app/listing-form/types.ts`
- API mapping helpers in `app/listing-form/api.ts`
- React Query hooks for draft creation, editor loading, and updates

## Draft Autosave

`useListingForm` owns the draft lifecycle:

1. A new form starts with local defaults and no listing ID.
2. When autosave needs a persisted row, it calls `POST /api/listing-drafts`.
3. The URL is replaced with `/listing-form/:id` after a draft is created.
4. Form changes are mapped to partial-update payloads and saved with `PATCH` after an 800 ms debounce. Untouched nullable fields are omitted, while deliberately cleared fields are sent as `null`.
5. Publish waits for in-flight autosave, then sends a final `PUT /api/listings/:id` with status `published`; cleared optional form values are represented by explicit `null` values.

Published listing edits do not draft-autosave. The UI warns before navigating away with unsaved published changes.

## Create, Update, Archive

Creation and update behaviour is split across service and repository code:

- `createDraftListingService` creates an empty property and draft listing.
- `replaceListingByIdService` handles submitted full-form `PUT` replacements.
- `patchListingByIdService` handles autosave and status-only `PATCH` updates while preserving omitted values.
- Both update services share edit-access checks, dynamic feature merging in `customFields`, property/listing updates, and image synchronization.
- `archiveListingByIdService` archives the listing rather than deleting it.

Status timestamps are managed by `resolveListingStatusTimestamps`.

## Image Uploads

Image endpoints use direct Node.js route handlers:

- `POST /api/image-uploads`
- `GET /api/image-uploads/:id`

Upload behaviour in `lib/images/image.service.ts`:

- requires an active admin or partner session
- requires edit access to the target listing
- accepts `.jpg`, `.jpeg`, `.png`, `.webp`, and `.avif`
- rejects files over 25 MB
- bounds the full multipart request to 26 MiB before parsing, including requests without `Content-Length`
- rejects images over 24 megapixels
- normalizes output to JPEG
- resizes within 1600 x 1600 without enlargement
- stores processed bytes in `listing_images.image_data`

Published images use `public, max-age=86400`, so browsers and CDNs may keep showing an image for up to a day after its listing is archived. Draft and private images use `private, max-age=60`, which keeps them out of shared caches.

## Built-In And Custom Field Storage

The listing form includes built-in fields and admin-configured feature fields.

Built-in listing fields are persisted in normalized columns on `listings` or `properties`, including:

- title, description, status, and unit number
- building type, bedrooms, bathrooms, square feet, rent, availability, lease term, primary heating type, included utilities, and deposit information
- application URL and contact fields, including an optional free-text contact role
- property name and address fields

`lib/listings/store.ts` saves each selected public boolean field as `custom_fields[definition.key] = true` on the listing.

Admins can mark individual fields as accessibility features, even within a mixed category. Only those fields appear in `accessibilityFeatures` on search results and listing details. The grouped `features` array includes both kinds. Details, previews and filters use `isAccessibilityFeature` to separate them. New fields default to Other features. Changing the flag leaves saved selections intact.

Public boolean fields are available for authoring and display regardless of `is_filterable`. Turning filterability off preserves saved values in the editor, listing details, and feature displays. Search filter options and the server-side `features` filter both require `is_filterable = true`. Non-public definitions are excluded from public listing responses.

Update payloads send all selected public boolean keys through `accessibilityFeatureIds` and the unit details through a single `unit` object. Form update/autosave payloads use explicit `null` when an author clears nullable listing data, including description, second address line, square footage, unit number, heating type, deposit information, and application URL. Full-form replacements require each of those form-owned fields as a value or `null`. The update API applies the same contract to availability date, neighbourhood, and coordinates while preserving omitted server-managed neighbourhood and coordinate data. New listings published without an availability date retain the available-today default.

Primary heating type is optional and appears beside included utilities in the form, detail preview, and listing details. It describes the unit's main heating system independently of whether heat is included in rent. Blank values remain unspecified; "Not sure" is an explicit answer. Duplication copies heating type with unit details and clears it for building-only copies.

The initial lease term has an info button in the form, detail preview, and listing details. Its explanation lives in `shared/housing-definitions.ts`, a typed collection of plain-language housing definitions. Edit the wording there so listers and searchers see the same copy, and add a term there when its explanation is needed in more than one place. Listing details adds the definition's searcher note after the shared description.

If a new listing field must be searchable, sortable, joined, or constrained at scale, prefer a normalized column. If it is project-configurable feature metadata, prefer `listing_field_definitions` plus `customFields`.

The default custom fields include `rent_controlled`, labelled "Rent Controlled" in the "Rental Details" category. It is an optional, public, filterable boolean that applies to the unit. Authors select it after confirming that the unit is subject to rent control. The field appears in listing forms and filters, and selected listings show it in their details. Existing listings are not assigned a value automatically.

The rent-control migration adds the definition to existing installations without changing a definition already using the `rent_controlled` key. Local seed data includes the same default definition.

### Contact role

The Property & Contact Info section accepts an optional contact role, such as "Property manager" or "Leasing coordinator". The preview and listing details show the role with the contact name. Existing listings can leave it blank.

The role is stored in `properties.contact_role`. Listing mutation payloads accept `contact.role`; omitting it preserves the saved role on updates, while `null` clears it. The editor returns `contactRole`, and the form sends `null` when a lister clears it. Duplication copies the role with building information for `all` and `building` scopes and leaves it blank for `unit` scope.

## Adding A Listing Feature

1. Decide whether the field belongs in `listings`, `properties`, `listing_field_definitions`, or `customFields`.
2. Update `shared/schemas/listings.ts` for API/form contracts.
3. Update `app/listing-form/types.ts` and mapping helpers.
4. Update `lib/listings/store.ts` for persistence mapping.
5. Update service/repository code if normalized columns or queries change.
6. Add or update tests for schema, mapping, specifications, or UI hooks.
7. Update this document and [API Reference](api-reference.md) if public behaviour changes.
