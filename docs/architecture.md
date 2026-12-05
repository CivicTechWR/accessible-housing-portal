# Architecture

This app is a Next.js 16 App Router project. Next.js 16 renamed Middleware to Proxy and has App Router conventions that differ from older versions, so use the installed docs in `node_modules/next/dist/docs/` as the source of truth before changing framework-specific code.

## High-Level Shape

```text
Browser
  -> App Router page/layout/client component
  -> optional server action or API route handler
  -> Zod schema validation
  -> domain service
  -> repository/specification helpers
  -> Drizzle ORM
  -> Postgres
```

The project keeps HTTP, UI, business rules, persistence, and shared contracts in distinct layers.

Transactional email follows an asynchronous path:

```text
invite service transaction
  -> application records + pg-boss job
  -> instrumentation.ts worker
  -> shared email service
  -> Resend
  -> submitted or failed application state
```

Enqueueing the job in the same Postgres transaction as the invite prevents a committed invite from losing its email job. The worker, rather than request-handling code, is the only provider-submission path.

Resend reports what happened to a submitted message through `/api/webhooks/resend`. The route stores each verified event, and `lib/email-delivery/resend-webhook-reconciliation.ts` applies it to the delivery attempt. The worker runs the same reconciliation every five minutes for events that could not be settled when they arrived. In the same job, `lib/email-delivery/invite-retry.ts` schedules a delayed new attempt for an invitation email that bounced recoverably.

| Layer                    | Owns                                                     | Examples                                                                           |
| ------------------------ | -------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| App Router pages/layouts | URL structure, server rendering, route-level access UI   | `app/listings/page.tsx`, `app/(admin)/admin/layout.tsx`                            |
| Client components/hooks  | Browser interactivity, forms, query state, optimistic UX | `app/listings/listings.tsx`, `app/listing-form/useListingForm.ts`                  |
| Route handlers           | HTTP method binding, request parsing, response status    | `app/api/listings/route.ts`, `app/api/listings/handlers.ts`                        |
| Shared schemas           | Runtime validation and inferred TypeScript contracts     | `shared/schemas/listings.ts`, `shared/schemas/account-management.ts`               |
| Services                 | Use cases, authorization checks, domain composition      | `lib/listings/listing.service.ts`, `lib/accounts/account.service.ts`               |
| Repositories             | Drizzle queries and transactions                         | `lib/listings/listing.repository.ts`, `lib/accounts/account.repository.ts`         |
| Specifications           | Reusable query predicates                                | `lib/listings/listing.specifications.ts`, `lib/accounts/account.specifications.ts` |
| Policies                 | Role and ownership decisions                             | `lib/policies/listing-policy.ts`, `lib/policies/account-policy.ts`                 |
| Database schema          | Tables, enums, indexes, inferred row types               | `db/schema.ts`                                                                     |
| Background email worker  | Durable enqueueing, retry and provider-submission state  | `instrumentation.ts`, `lib/email-queue/*`                                          |

## App Router Conventions

Top-level routing code lives in `app/`.

- `page.tsx` exposes a route.
- `layout.tsx` wraps a route segment and its children.
- `loading.tsx`, `error.tsx`, and `not-found.tsx` provide segment-level states.
- `route.ts` exposes an API Route Handler.
- Route groups such as `(admin)` and `(listing-author)` organize code without changing the URL.

Examples:

| File                                              | URL                 |
| ------------------------------------------------- | ------------------- |
| `app/page.tsx`                                    | `/`                 |
| `app/listings/page.tsx`                           | `/listings`         |
| `app/listings/[id]/page.tsx`                      | `/listings/:id`     |
| `app/(listing-author)/listing-form/page.tsx`      | `/listing-form`     |
| `app/(listing-author)/listing-form/[id]/page.tsx` | `/listing-form/:id` |
| `app/(admin)/admin/users/page.tsx`                | `/admin/users`      |
| `app/api/listings/route.ts`                       | `/api/listings`     |

Components are Server Components by default. Add `"use client"` only for components that need browser APIs, event handlers, local state, React Hook Form, React Query, or `useEffect`.

## Server-First Listings

The listings page follows [ADR 0001](adr/0001-server-first-listings-data-fetching.md). Initial listing data is loaded on the server:

```text
app/listings/page.tsx
  -> getListingsService(query)
  -> findListingSummaries(...)
```

After hydration, browser-driven filter changes use React Query through `/api/listings`. The API handler calls the same `getListingsService`, so server render and client refetches share filtering and visibility rules. Listing pages and listing APIs require an active session at the proxy layer; service policy still decides whether draft and archived listings are visible to the actor.

## Route Handler Pattern

Most API routes use `next-rest-framework`:

```text
route.ts
  -> declares methods, input schemas, output schemas, statuses
handlers.ts
  -> reads request data
  -> calls service
  -> maps DomainResult errors
service.ts
  -> owns business behaviour
```

Keep route handlers thin. Do not put Drizzle queries or business rules directly in handlers.

Binary image upload routes are the exception. They use direct `Request`/`Response` handlers with `runtime = "nodejs"` because they process multipart files and image buffers.

## Service And Repository Boundary

Services answer use-case questions:

- Can this actor do this?
- Which repository operations need to happen together?
- How should domain errors be represented?
- How should persisted data map to response contracts?

Repositories answer persistence questions:

- What tables are queried?
- Which joins, filters, sort orders, and transactions are needed?
- What fields are selected or updated?

Specifications keep reusable Drizzle predicates out of services so filters stay testable and composable.

## Shared Contracts

Use `shared/schemas/*.ts` for data crossing a boundary:

- API query parameters
- API request bodies
- API response bodies
- form payloads that map to API payloads
- route params

Pattern:

```ts
export const exampleSchema = z.object({ ... })
export type Example = z.infer<typeof exampleSchema>
```

When an endpoint changes, update the schema first, then route outputs, handlers, services, UI callers, tests, and documentation.

## Auth And Authorization

Auth is deliberately layered:

- `lib/auth.ts` configures Better Auth, database sessions, passkeys, authenticator-app 2FA, and invite-only password setup.
- `proxy.ts` checks for a session cookie to redirect unauthenticated visitors; services verify the database session and application permissions.
- Route-group layouts such as `app/(admin)/admin/layout.tsx` and `app/(listing-author)/layout.tsx` enforce route-level UI access.
- Admin services call `requireAdminActor` from `lib/auth/admin-actor.ts`, which checks the role and returns a branded `AdminActor`. Admin-only repository and store functions, and `createInvite`, take that `AdminActor` as their first parameter, so a caller that skips the role check fails typecheck.
- Other API handlers and services call `requireListingWriteSession` or `getOptionalSession` as needed.
- An oxlint rule stops files in `app/` and `components/` from importing `*.repository` and `*store` modules. They call a service instead.
- Policies in `lib/policies/*` make role and ownership decisions.

The proxy is not the only authorization layer. Any page, server action, service, or API endpoint that exposes protected behaviour must enforce its own role-specific rules.

Current proxy-level protected route families are `/admin`, `/listings`, `/listing-form`, `/my-listings`, `/api/admin`, and `/api/listings`.

## Client State

The root layout wraps the app in `QueryProvider`, which creates a TanStack Query client with:

- `refetchOnWindowFocus: false`
- `retry: 1`
- `staleTime: 30_000`

Current listing filters use `nuqs` to keep query state URL-driven. React Query handles browser refetches after the initial server render.

## Database Client

`db/client.ts` exports `db` as a lazy proxy around Drizzle and `postgres`. This avoids opening a database connection at module import time and keeps Next build-time module evaluation safer.

If you add another server SDK or database client, use a lazy getter or proxy pattern rather than initializing it at module scope.

The email queue follows the same principle. `lib/email-queue/queue.ts` lazily starts and caches a process-wide pg-boss instance. `instrumentation.ts` starts its workers only in the Node.js runtime when `EMAIL_WORKER_ENABLED=true`, so builds, tests, scripts, and non-worker processes do not start pollers.

## Adding A Feature

Use this workflow for most product changes:

1. Identify the domain area and current owner files.
2. Add or update Zod schemas in `shared/schemas` for any changed boundary contract.
3. Update `db/schema.ts` and generate a migration if persistence changes.
4. Add repository methods for new queries or transactions. Admin-only methods take `AdminActor` as their first parameter.
5. Add service methods for business rules and authorization.
6. Add or update route handlers if the behaviour is exposed over HTTP.
7. Add or update pages, components, hooks, or server actions.
8. Add focused tests for pure logic, schemas, policies, specifications, and risky mappings.
9. Update docs when behaviour, setup, routes, schemas, or data model change.

## Common Pitfalls

- Putting queries directly in components or route handlers instead of repositories.
- Duplicating validation outside `shared/schemas`.
- Trusting `proxy.ts` as the only authorization check.
- Importing server-only modules into Client Components.
- Initializing Postgres, Resend, or other server clients at module scope.
- Submitting transactional email outside the durable queue worker.
- Changing `db/schema.ts` without generating a migration.
- Adding listing fields without deciding whether they belong in normalized columns, `customFields`, or `listing_field_definitions`.
