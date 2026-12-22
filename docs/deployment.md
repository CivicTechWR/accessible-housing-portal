# Deployment and operations

Run the app on Railway as a long-lived Next.js server with PostgreSQL and the email worker enabled. Each environment uses its own database, secrets, and public origin.

## CI

GitHub Actions workflow: `.github/workflows/ci.yml`.

Triggers:

- pull requests targeting `main`
- pushes to `main`
- pushes to `rewrite`
- manual workflow dispatch

Jobs:

| Job                       | Commands                                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Lockfile, Lint and Format | `npm ci`, `npm run lockfile:check`, `git diff --exit-code -- package.json package-lock.json`, `npm run lint`, `npm run format:check` |
| Tests                     | `npm ci`, `npm run test`, `npm run test:integration`                                                                                 |
| Build                     | `npm ci`, `npm run build`                                                                                                            |
| Playwright E2E            | `npm ci`, `npx playwright install --only-shell chromium`, `npm run test:e2e`                                                         |

CI uses Node 26 with npm cache enabled.

## Dockerfile

`Dockerfile` is production-oriented:

1. Starts from `node:26.12.1-slim`.
2. Runs `npm ci`.
3. Copies the repository.
4. Runs `npm run build`, removes the build cache, and gives the `node` user ownership of `.next`, all in one layer.
5. Sets `NODE_ENV=production` and `PORT=3100`.
6. Starts the Next.js server using the injected `PORT` and environment variables.

## Docker Compose

`docker-compose.yml` is a local development stack. It currently defines:

- `db`, a `postgres:16-alpine` container named `ahp-db`
- `app`, a Next.js development container named `ahp-app`

The database service:

- creates the `affordable_housing_portal` database
- uses `postgres` / `postgres` local credentials
- exposes `${POSTGRES_PORT:-5433}:5432`
- stores data in the `ahp-postgres-data` volume
- includes a `pg_isready` healthcheck

The app service:

- builds from `Dockerfile.dev`
- waits for the database healthcheck
- mounts the repository into `/app`
- exposes `3000:3000`
- reads local authentication and email configuration
- sets `EMAIL_WORKER_ENABLED=true` so the development server processes queued email
- runs `npm run db:migrate && npm run db:seed && npm run dev -- --hostname 0.0.0.0 --port 3000`

Commands:

```bash
npm run docker:up
npm run docker:logs
npm run docker:down
npm run docker:down:volumes
```

## Development Dockerfile

`Dockerfile.dev` is a development image:

- starts from `node:26.12.1-slim`
- runs `npm ci`
- copies the repo
- exposes port 3000
- runs `npm run dev -- --hostname 0.0.0.0 --port 3000`

The Docker Compose `app` service builds from `Dockerfile.dev` and overrides its default command to run migrations and seeds before `next dev`.

## Railway configuration

Run a long-lived Node.js process with PostgreSQL and `EMAIL_WORKER_ENABLED=true`. Set the build command to `npm run build` and start command to `npm run start -- --hostname 0.0.0.0 --port $PORT`. Apply `npm run db:migrate` as an explicit release step against the intended database. Do not seed mock listings in production.

| Setting                          | Production                                  |
| -------------------------------- | ------------------------------------------- |
| `BETTER_AUTH_URL`                | `https://homehub.unioncommunityhousing.org` |
| Passkey RP ID, derived from URL  | `homehub.unioncommunityhousing.org`         |
| Trusted origin, derived from URL | `https://homehub.unioncommunityhousing.org` |

Use distinct `DATABASE_URL`, `BETTER_AUTH_SECRET`, `EMAIL_JOB_SECRET`, and `RESEND_WEBHOOK_SECRET` values for each environment. Authentication and job secrets need at least 32 random characters; the webhook secret is supplied by Resend. Set `EMAIL_TRANSPORT=resend`, `RESEND_API_KEY`, and an `EMAIL_FROM` address on a Resend-verified domain. Captured email is only for local development.

Configure each custom domain and its TLS certificate in Railway. Add only the DNS records Railway supplies for the selected service. For email, configure the sender-domain verification records supplied by Resend, including DKIM and SPF, and choose an appropriate DMARC policy. The web domain and sender domain need not be the same.

The application uses a fixed public origin and host-only cookies. Keep each environment's cookies separate. Do not add wildcard trusted origins, cross-domain cookies, or forwarded-host trust.

Rate limiting trusts only Railway's edge-supplied `X-Real-IP` header. It ignores `X-Forwarded-For`, `Forwarded`, and `CF-Connecting-IP`. Keep the application origin reachable only through the trusted edge. An exposed origin would let callers forge `X-Real-IP`. Any additional proxy must preserve the original Origin and overwrite the trusted client-IP header, never pass through a caller's value or append to it. See [Railway request headers](https://docs.railway.com/networking/public-networking/specs-and-limits) and [Better Auth proxy trust](https://www.better-auth.com/docs/concepts/rate-limit#connecting-ip-address).

All application instances must use the same PostgreSQL database for the `auth_rate_limits` table. See [password-reset limits](auth-and-admin.md#account-security) for the request budget and recovery period.

Passkeys require HTTPS outside localhost. A passkey is tied to the hostname it was enrolled on, so users enroll separately in each environment. Use `http://localhost:<port>` consistently for local development rather than alternating between localhost and 127.0.0.1.

The Dockerfile starts Node directly and uses Railway's injected variables. The optional `*:secrets` scripts remain available for explicit Infisical workflows.

## Pull request previews

Railway PR environments run in the `home-hub-previews` project, separate from production. Railway creates them only for pull requests opened by members of the project's workspace, and bot pull requests stay off. Each preview gets its own Postgres and is copied from the project's `preview` base environment, so set these variables once on that environment:

- `PREVIEW_SEED=true` and a `REVIEW_PASSWORD` of at least 12 characters
- `PREVIEW_SEED_PROJECT` set to the preview project's name, `home-hub-previews`, so the review seed runs only in that project. Type the name as plain text. A `${{RAILWAY_PROJECT_NAME}}` reference resolves to whichever project the variable is copied into, so the seed would run there too.
- `BETTER_AUTH_URL` set to `https://${{RAILWAY_PUBLIC_DOMAIN}}`, so each preview uses its own origin
- `EMAIL_WORKER_ENABLED=false` and no `RESEND_API_KEY`, so previews never send email and the app can sleep when idle

Give the app service a Railway-generated domain, since `RAILWAY_PUBLIC_DOMAIN` is empty without one. Turn on App Sleeping for both the app and Postgres. Set the pre-deploy command to `npm run db:prepare-preview` in the service settings, not in a committed config file, which would also apply to production. It waits up to 60 seconds for Postgres to accept connections, since a sleeping preview database takes a few seconds to wake, then applies migrations, seeds the mock listings, and creates the review accounts from `scripts/seed-auth-review.ts`, such as `admin@homehub.test`, all sharing `REVIEW_PASSWORD`. It runs on every deploy and resets the seeded records each time. Share `REVIEW_PASSWORD` through the team password manager, not in pull requests. The review seed runs only when `RAILWAY_PROJECT_NAME` matches `PREVIEW_SEED_PROJECT`, and refuses when `PREVIEW_SEED_PROJECT` is unset, so update the variable if you rename the project. Never set `PREVIEW_SEED` or `PREVIEW_SEED_PROJECT` in production.

## Migrations

The production Docker image does not automatically run migrations. Apply migrations explicitly before or during release with the environment pointed at the target database.

The local Docker Compose app service does run migrations and seeds on startup against the Compose Postgres service.

Available commands:

```bash
npm run db:migrate
npm run db:migrate:secrets
```

Use `db:migrate:secrets` when Infisical `dev` secrets are the intended target. Before migrating any deployed environment, check which database `DATABASE_URL` points at.

pg-boss creates and migrates its own `pgboss` schema when the queue starts; do not generate a Drizzle migration for that schema.

## Transactional Email Worker

`instrumentation.ts` starts the in-process pg-boss worker only in the Node.js runtime and only when `EMAIL_WORKER_ENABLED=true`. Enable it on the long-lived application server. If every process leaves the variable unset, requests can still enqueue jobs but no process will submit them to the provider.

The worker retries transient provider failures with bounded exponential backoff, honours `Retry-After`, and defers daily quota failures without consuming retries. Permanent failures and exhausted retry/deferral chains enter `email_send_dead_letter`; the dead-letter worker records the failure on the source invite so the admin UI can surface it.

Those are submission retries: the provider did not accept the request. A delivery retry is separate. When Resend accepts an invitation email and later reports a recoverable bounce (`Transient` with subtype `General` or `MailboxFull`), the worker sends the same invitation link again as a new attempt, 4 hours after the worker sees the first bounce and 24 hours after it sees a second, three attempts at most. The five-minute `resend_webhook_reconciliation` job schedules these from the stored attempt rows, so a missed one is scheduled on the next run. Each one logs `[email-queue] Invite <id> bounced recoverably; attempt <n> is scheduled for <time>`, and a scheduling error logs `[email-queue] Failed to schedule a retry after invite attempt <id>` and is tried again five minutes later. Nothing else is retried automatically. Permanent and undetermined bounces, suppressions, complaints, failures and delays wait for an administrator, who can resend the invitation. See `docs/domain-model.md` for the full rules.

The retry needs no configuration and no migration. It does need the Resend webhook below, because bounces arrive through it, and a process with `EMAIL_WORKER_ENABLED=true`.

Monitor server logs for `[email-queue]` errors and inspect the pg-boss queues when invites remain queued. Treat `EMAIL_JOB_SECRET` rotation as an operational migration: queued invite URLs are encrypted with a derived key, so drain or replace outstanding jobs before rotating it.

## Resend webhook

Deploy the database migration and application route before registering the webhook in Resend. For each environment, configure the HTTPS endpoint as `<public origin>/api/webhooks/resend`, subscribe to `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.failed`, `email.suppressed`, and `email.complained`, then store the endpoint signing secret as `RESEND_WEBHOOK_SECRET` in that environment. Events outside that list are acknowledged without being stored. Each one logs `[resend-webhook] Acknowledged unsupported event type`, so watch for that line as a sign the subscription has drifted.

Send a provider test event and confirm that it returns `200` and creates one `resend_webhook_events` row. A test event matches no delivery attempt, so its row ends as `unmatched`. Re-deliver the same event and confirm that it remains one row. Only missing signature headers and signature failures return `400`. Signed events that cannot be stored, because they have no type or email id, return `200` and log a `[resend-webhook] Acknowledged an unstorable` warning. Storage failures return `500` so Resend can retry. Do not log or retain raw payloads.

Each stored event updates its `email_delivery_attempts` row before the route responds. An error at that step does not change the response. The event is already stored, so the route returns `200`, marks the row `failed`, and logs `[resend-webhook] Failed to reconcile stored event`. The long-lived email worker schedules a `resend_webhook_reconciliation` job every five minutes. It retries `pending` and `failed` rows and matches `unmatched` rows whose attempt has since saved its provider email id, so recovery never waits for another webhook delivery.

An event that matches no attempt logs `[resend-webhook] No delivery attempt matches stored event` with its svix id and event type, and its row stays `unmatched`. Expect these for mail sent by another environment that shares the Resend account. Rows that stay `pending` or `failed` mean the worker is not running or reconciliation keeps failing.

Operational receipt rows are retained for 90 days. The long-lived email worker schedules a daily `resend_webhook_retention` job at 03:17 UTC; it deletes every row older than 90 days by the indexed `webhook_received_at` column, whatever its `processing_status`. Keep `EMAIL_WORKER_ENABLED=true` on at least one application process so the retention, reconciliation, and email-delivery jobs run. See issue #344 for when a separate webhook service would be worth it.

The webhook ledger has no application read endpoint and stores no raw payload or free-form provider diagnostic. Restrict direct database access to authorized operators.

## Build-Safe Server Code

`next build` evaluates modules. Server clients that require runtime secrets should be lazily initialized. The database client already follows this pattern in `db/client.ts`.

When adding new server integrations:

- do not create SDK clients at module scope if they require environment variables
- expose a getter or lazy proxy
- fail with a clear error only when the integration is actually used
- keep integration code in server-only modules

## Release Checklist

1. CI is green.
2. Database migrations are reviewed and applied to the target database.
3. Required secrets, including `EMAIL_WORKER_ENABLED=true` and `RESEND_WEBHOOK_SECRET`, exist in the target Railway environment.
4. `BETTER_AUTH_URL` matches the public deployment URL.
5. Invite email settings are valid and the worker starts successfully if account invites will send email.
6. The container is started with the intended `PORT`.
7. Smoke test sign-in, listing search, listing detail, admin access, image retrieval, invite submission status from queued to submitted or failed, and one signed Resend webhook event.
