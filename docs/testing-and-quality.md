# Testing And Quality

This project uses Jest for unit tests, the Node.js test runner for PostgreSQL integration tests, oxlint for linting, oxfmt for formatting, TypeScript strictness, and Husky hooks for local quality gates.

## Commands

| Command                    | Purpose                                                                         |
| -------------------------- | ------------------------------------------------------------------------------- |
| `npm test`                 | Run all Jest tests.                                                             |
| `npm run test:unit`        | Run tests matching `.unit.test.`.                                               |
| `npm run test:integration` | Run `test/integration/*.test.ts` against `TEST_DATABASE_URL`.                   |
| `npm run screenshots`      | Capture a full-page screenshot of every page with Playwright.                   |
| `npm run test:e2e`         | Run every Playwright spec in `e2e/`: screenshots, behaviour specs and journeys. |
| `npm run typecheck`        | Run `tsc --noEmit`.                                                             |
| `npm run lint`             | Run oxlint.                                                                     |
| `npm run lint:fix`         | Apply oxlint fixes.                                                             |
| `npm run format`           | Format with oxfmt.                                                              |
| `npm run format:check`     | Check formatting.                                                               |
| `npm run build`            | Run a production Next.js build.                                                 |
| `npm run lockfile:check`   | Check package lockfile integrity.                                               |

## Jest Setup

Jest is configured in `jest.config.js` with:

- `testEnvironment: "jsdom"`
- `ts-jest` transforms
- `@/*` mapped to the repository root
- `server-only` mapped to `test/mocks/server-only.ts`

The installed Next.js Jest guide notes that async Server Components are not a strong fit for Jest. Prefer focused tests around schemas, services, policies, specifications, hooks, and pure mapping functions. Use broader browser or end-to-end coverage when async Server Component behaviour needs confidence.

## Playwright Screenshots

`npm run screenshots` captures every page at desktop (1440×900) and mobile (Pixel 7 settings with a 375px-wide viewport) sizes. 375px is the narrowest phone still in common use, so it is the phone size most likely to show a layout problem. One-time setup:

```bash
npx playwright install chromium
docker compose up -d db
```

Playwright starts its own `next dev` server on port 3100 (`E2E_PORT`) with `.next-review` as its build directory, so it can run beside `npm run dev`. It never reuses a server already on that port, so stop any leftover one first. Before the server starts, `e2e/prepare-database.ts` deletes any `homehub_auth_review` database on the Compose Postgres (`127.0.0.1:5433`), then creates, migrates, and seeds a new one. It stops with an error if anything is still connected to that database, such as a Playwright run in another checkout. It also seeds review accounts with a test-only password and a pending invite. Set `E2E_DATABASE_URL` to use a different local Postgres. It must stay a local database named `homehub_auth_review`.

`e2e/auth.setup.ts` signs in once each as a searcher, a partner (the owner of the seeded listing), and an admin through the auth API. Each page in `e2e/pages.ts` is captured as the role that can open it. The test fails if a protected page redirects to sign-in. Screenshots are written to `e2e/screenshots/<desktop|mobile>/<page>.png`; the HTML report (`npx playwright show-report e2e/report`) keeps traces of failed tests. The screenshots are committed so reviewers can see every page; re-run `npm run screenshots` and commit the changed images when a page's appearance changes. The report is git-ignored, and `.dockerignore` keeps `e2e/` out of the production image.

`e2e/fixtures.ts` replaces every browser request that leaves the app, so screenshots are stable and need no network. Listing photos and other outside images get a local placeholder, the OpenFreeMap style gets a blank background (listing markers still render), and all other outside requests are blocked. Page data still comes from the seeded database.

CI runs `npm run test:e2e` in the `Playwright E2E` job against a `homehub_auth_review` Postgres service. That runs every spec in `e2e/`, so a failing behaviour test or journey fails the job the same way a broken page does. The screenshots and HTML report are uploaded as the `playwright-screenshots` artifact on each run.

Behaviour specs live next to `screenshots.spec.ts` in `e2e/` and import `test` from `e2e/fixtures.ts` so outside requests stay mocked. Run one locally with `npx playwright test e2e/<name>.spec.ts`.

`e2e/reflow.spec.ts` checks WCAG 2.1 AA 1.4.10 Reflow. It opens each page in `e2e/pages.ts` at 320px wide and fails if the document, or a pane that scrolls on its own such as the results list on `/listings`, holds content wider than itself. The failure names the page, the pane and the widest element. It checks each page as it first loads, so loading skeletons, open menus and sheets are not covered. It runs in the `mobile` project only, takes no screenshots, and leaves out the `desktopOnly` pages. `e2e/open-page.ts` holds the loading steps it shares with the screenshot spec.

When you add a page under `app/`, add it to `e2e/pages.ts` so it gets screenshots and the reflow check. Admin screens aren't designed for mobile, so they set `desktopOnly: true` and are captured at desktop size only.

## Playwright journeys

Journeys are the specs in `e2e/journeys/`. Each one completes a task that saves a change, such as publishing a listing or resetting a password, and checks what the next person sees. The other specs only read the seeded data. Validation, rate limits, email retries and concurrency belong in the unit and integration tests.

Run one journey, or all of them, without the screenshots and behaviour specs:

```bash
npx playwright test --project=journeys --no-deps publish-listing
npx playwright test --project=journeys --no-deps
```

Without `--no-deps`, Playwright first runs the whole `desktop` and `mobile` projects, because the `journeys` project depends on them. Journeys publish listings and add accounts and custom fields, which would change the screenshots if they ran earlier. If a `desktop` or `mobile` test fails, Playwright skips the journeys.

Journeys run beside each other in any order, so each one brings its own data:

- `openPageAs(role)` from `e2e/fixtures.ts` opens a separate browser context signed in to a new account. Call it once per person in the journey. `openPageAs("anonymous")` gives a signed-out visitor.
- `createAccount(role)` from `e2e/accounts.ts` adds an account without signing in, for journeys that use the sign-in form.
- Titles, addresses and field labels include a random id, so a retry or a parallel run never finds another attempt's data.

Every context sends its own `X-Real-IP` address, the header the hosting proxy sets. Better Auth's rate limits stay on, and each person has their own allowance.

The Playwright server runs the email worker with `EMAIL_TRANSPORT=capture`. Invite and reset emails go through the real queue and are written to `.review/e2e-emails`, which is cleared before each run. `openEmail` in `e2e/journeys/helpers.ts` waits for a message and shows it in the page, so the journey clicks the link in the email.

When you add a journey:

1. Add one file to `e2e/journeys/` and import `test` from `e2e/fixtures.ts`.
2. Open every page with `openPageAs`. Never use the shared review accounts, the seeded listings or the seeded invite, because the screenshots need them unchanged.
3. Wrap each stage in `test.step` with a plain sentence. The report then reads as a description of the task.
4. Find elements by role, label or visible text, and check the saved result after a full page load.
5. Call `waitForHydration` on the first control you use after a full page load. Before that, React ignores clicks and typing.
6. Add a helper to `e2e/journeys/helpers.ts` only when a second journey needs it.

Check a new journey for flakiness with `npx playwright test --project=journeys --no-deps --repeat-each=3`.

## Existing Test Patterns

Current tests cover:

- custom listing field ordering
- listing custom field mapping and submitted feature id handling
- listing specifications
- route policy matching
- address utilities
- listing form schemas and API mapping
- listing apply-button confirmation and no-URL fallback behaviour
- listing detail utilities display behaviour
- custom listing field dashboard utilities
- listing filter hooks/components
- price range input behaviour
- transactional email provider error classification and idempotency
- queue enqueueing, deduplication, retry configuration, and worker startup gating
- quota/rate-limit deferral, dead-letter handling, and invite submission status mapping
- queued-secret encryption, redaction, and plaintext-sensitive-data prevention

Test naming convention:

```text
*.unit.test.ts
*.unit.test.tsx
```

## What To Test

Add focused tests when changing:

- Zod schemas in `shared/schemas`
- policy functions in `lib/policies`
- route matching in `lib/auth/route-policy.ts`
- Drizzle specification builders in `lib/*/*.specifications.ts`
- mappers between form data, API payloads, and persistence
- money/date conversion logic
- custom-field ordering or display behaviour
- hooks with non-trivial state transitions

Database integration tests use `node --test` with `--conditions=react-server` and `tsx`. Set `TEST_DATABASE_URL` to a disposable PostgreSQL database before running `npm run test:integration`. The tests apply the committed migrations and exercise authentication concurrency, account deletion, email delivery, Resend webhook idempotency, retention, and reconciliation into delivery attempts, automatic retries of bounced invitation emails, and listing feature persistence and filtering. Test files run sequentially because they share the database's migration history. Without `TEST_DATABASE_URL`, the integration suite is skipped. CI supplies a dedicated PostgreSQL service and runs both test commands.

Use this integration pattern for behaviour that depends on database transactions or locking. Keep pure business logic in focused unit tests.

## Hooks

The local hooks are:

- `.husky/pre-commit`
- `.husky/pre-push`

Pre-commit runs:

```bash
node_modules/.bin/gitleaks-secret-scanner
npx lint-staged
npm run typecheck
```

Pre-push runs:

```bash
npm run build
```

These hooks are not a substitute for running targeted tests while developing.

## CI

GitHub Actions runs lockfile, lint, and format checks in one job, plus test, build, and Playwright end-to-end jobs, for pull requests to `main` and pushes to `main` or `rewrite`. See [Deployment and Operations](deployment.md) for the exact workflow shape.

## Review Checklist

Before opening a PR:

1. Run the checks relevant to the change.
2. Include testing notes in the PR description.
3. Confirm schemas and docs are updated for changed contracts.
4. Confirm migrations are included for schema changes.
5. Confirm protected behaviour has service-level authorization.
6. Confirm new Client Components do not import server-only modules.
7. Confirm new server SDK/database clients use lazy initialization.

## Documentation Checks

There is no dedicated markdown linter. Treat docs like code:

- keep commands copy-pastable
- link to owning files when possible
- update docs in the same PR as behaviour changes
- remove stale setup instructions when scripts or Docker behaviour changes
