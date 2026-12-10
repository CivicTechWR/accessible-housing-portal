import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { eq, inArray, like, or, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import type { Job, PgBoss } from "pg-boss";

import { GET, POST } from "@/app/api/auth/[...all]/route";
import { db } from "@/db";
import {
  authRateLimits,
  listingImages,
  listings,
  passkeys,
  properties,
  savedListings,
  savedSearches,
  twoFactors,
  users,
} from "@/db/schema";
import { deleteRecordsBeforeUser } from "@/lib/accounts/account-deletion";
import { auth } from "@/lib/auth";
import { currentAgreementVersions } from "@/lib/auth/agreement-versions";
import type { AdminActor } from "@/lib/auth/admin-actor";
import { createInvite } from "@/lib/auth/invite-service";
import type { EmailJobData } from "@/lib/email-queue/email-job";
import { EMAIL_QUEUE, getEmailQueue } from "@/lib/email-queue/queue";
import { processEmailJob } from "@/lib/email-queue/worker";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
const password = "Integration-password-646!";
const accountIds: string[] = [];
const inviteIds: string[] = [];
let captureDir: string;
let inviterId: string;
let boss: PgBoss;
let lastIp = 0;

// Each call is another client, so requests share a rate limit only when they are given the same IP.
const nextIp = () => `198.51.100.${++lastIp}`;

function post(path: string, body: unknown, { cookie = "", ip = nextIp() } = {}) {
  return POST(
    new Request(`http://localhost:3000/api/auth/${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        "x-real-ip": ip,
        cookie,
      },
      body: JSON.stringify(body),
    }),
  );
}

async function findEmailJobs(key: "userId" | "inviteId", id: string) {
  const rows = await db.execute<{ id: string; name: string; data: EmailJobData }>(sql`
    select id, name, data from pgboss.job where name = ${EMAIL_QUEUE} and data->>${key} = ${id}
  `);
  return rows.map(
    (row) => ({ ...row, signal: new AbortController().signal }) as unknown as Job<EmailJobData>,
  );
}

/**
 * An account with a row in every table that holds data about a person. Invitation, activation,
 * sign-in and email records come from the real flows. The last two leave unfinished business: a
 * queued reset email and a passkey setup that was started and abandoned.
 */
async function createAccount() {
  const invite = await createInvite({ userId: inviterId, role: "admin" } as unknown as AdminActor, {
    email: `${crypto.randomUUID()}@example.test`,
    fullName: "Deletion test partner",
    role: "partner",
    organization: null,
    sendInviteEmail: true,
  });
  const { userId, email, inviteId } = invite;
  accountIds.push(userId);
  inviteIds.push(inviteId);
  for (const job of await findEmailJobs("inviteId", inviteId)) await processEmailJob(boss, job);

  const token = new URL(invite.inviteUrl).searchParams.get("token");
  const activation = await post("reset-password", {
    token,
    newPassword: password,
    agreementVersions: currentAgreementVersions,
  });
  assert.equal(activation.status, 200);
  const signIn = await post("sign-in/email", { email, password });
  assert.equal(signIn.status, 200);
  const cookie = signIn.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");

  const audit = { createdByUserId: userId, updatedByUserId: userId };
  const [property] = await db
    .insert(properties)
    .values({
      ownerUserId: userId,
      name: "Deletion test property",
      street1: "123 Test St",
      city: "Waterloo",
      province: "ON",
      postalCode: "N2L 3G1",
      country: "Canada",
      ...audit,
    })
    .returning();
  assert.ok(property);
  const [listing] = await db
    .insert(listings)
    .values({
      propertyId: property.id,
      title: "Deletion test listing",
      status: "published",
      bedrooms: 1,
      bathrooms: 1,
      monthlyRentCents: 120_000,
      ...audit,
    })
    .returning();
  assert.ok(listing);
  await db
    .insert(listingImages)
    .values({ listingId: listing.id, uploadedByUserId: userId, imageData: Buffer.from("photo") });
  await db.insert(savedListings).values({ userId, listingId: listing.id });
  await db.insert(savedSearches).values({ userId, name: "Saved search", filters: {} });
  await db.insert(twoFactors).values({ userId, secret: "secret", backupCodes: "codes" });
  await db.insert(passkeys).values({
    userId,
    publicKey: "key",
    credentialID: crypto.randomUUID(),
    counter: 0,
    deviceType: "singleDevice",
    backedUp: false,
  });

  await auth.api.requestPasswordReset({ body: { email } });
  const passkeySetup = await GET(
    new Request("http://localhost:3000/api/auth/passkey/generate-register-options", {
      headers: { cookie, "x-real-ip": nextIp() },
    }),
  );
  assert.equal(passkeySetup.status, 200);

  return { userId, email, inviteId, cookie, propertyId: property.id, listingId: listing.id };
}

type Account = Awaited<ReturnType<typeof createAccount>>;

/** How many rows in each application table mention the account or anything that belongs to it. */
async function countRows(account: Account) {
  const ids = [
    account.userId,
    account.email,
    account.inviteId,
    account.propertyId,
    account.listingId,
  ];
  const tables = await db.execute<{ name: string }>(sql`
    select table_name as name from information_schema.tables
    where table_schema = 'public' order by table_name
  `);
  const counts: Record<string, number> = {};
  for (const { name } of tables) {
    const [row] = await db.execute<{ count: number }>(sql`
      select count(*)::int as count from ${sql.identifier(name)} as record
      where record::text ~ ${ids.join("|")}
    `);
    if (row?.count) counts[name] = row.count;
  }
  return counts;
}

describe("account deletion with PostgreSQL", { skip: !testDatabaseUrl }, () => {
  before(async () => {
    assert.ok(testDatabaseUrl);
    captureDir = await mkdtemp(join(tmpdir(), "delete-account-email-"));
    Object.assign(process.env, {
      DATABASE_URL: testDatabaseUrl,
      NODE_ENV: "test",
      BETTER_AUTH_URL: "http://localhost:3000",
      BETTER_AUTH_SECRET: "integration-test-secret-646-not-for-production",
      EMAIL_JOB_SECRET: "integration-email-secret-646-not-for-production",
      EMAIL_TRANSPORT: "capture",
      EMAIL_CAPTURE_DIR: captureDir,
      EMAIL_WORKER_ENABLED: "false",
    });
    await migrate(db, { migrationsFolder: "./drizzle" });
    boss = await getEmailQueue();
    inviterId = crypto.randomUUID();
    accountIds.push(inviterId);
    await db.insert(users).values({
      id: inviterId,
      email: `${inviterId}@example.test`,
      fullName: "Deletion test administrator",
      role: "admin",
      status: "active",
    });
  });

  after(async () => {
    try {
      await db.execute(sql`
        delete from pgboss.job where ${or(
          inArray(sql`data->>'userId'`, accountIds),
          inArray(sql`data->>'inviteId'`, inviteIds),
        )}
      `);
      for (const id of accountIds) await deleteRecordsBeforeUser(id, db);
      await db.delete(users).where(inArray(users.id, accountIds));
      await db.delete(authRateLimits).where(like(authRateLimits.key, "198.51.100.%"));
    } finally {
      await boss?.stop();
      await db.$client.end();
      if (captureDir) await rm(captureDir, { recursive: true, force: true });
    }
  });

  it("deletes every record of the account and leaves other accounts alone", async () => {
    const account = await createAccount();
    const neighbour = await createAccount();
    const neighbourRows = await countRows(neighbour);
    assert.deepEqual(Object.keys(await countRows(account)), [
      "accounts",
      "email_deliveries",
      "email_delivery_attempts",
      "listing_images",
      "listings",
      "passkeys",
      "properties",
      "saved_listings",
      "saved_searches",
      "sessions",
      "two_factors",
      "user_agreement_acceptances",
      "user_invites",
      "users",
      "verifications",
    ]);

    const response = await post("delete-user", { password }, account);

    assert.equal(response.status, 200);
    assert.match(response.headers.getSetCookie().join("\n"), /session_token=;.*Max-Age=0/);
    assert.deepEqual(await countRows(account), {});
    assert.deepEqual(await countRows(neighbour), neighbourRows);

    // Jobs outlive the account: the reset email was still queued and a job can be delivered twice.
    const jobs = [
      ...(await findEmailJobs("userId", account.userId)),
      ...(await findEmailJobs("inviteId", account.inviteId)),
    ];
    const results = [];
    for (const job of jobs) results.push(await processEmailJob(boss, job));
    assert.deepEqual(results, [
      { status: "skipped", reason: "reset_unavailable" },
      { status: "skipped", reason: "invite_not_found" },
    ]);
  });

  it("deletes nothing without the correct password and rate limits the attempts", async () => {
    const account = await createAccount();
    const rows = await countRows(account);
    const client = { cookie: account.cookie, ip: nextIp() };
    const statuses: number[] = [];
    for (const body of [
      {},
      { password: "" },
      { password: "Incorrect-password-646!" },
      { password },
    ]) {
      statuses.push((await post("delete-user", body, client)).status);
    }
    assert.deepEqual(statuses, [400, 400, 400, 429]);
    assert.deepEqual(await countRows(account), rows);
  });

  it("refuses to delete an administrator", async () => {
    const account = await createAccount();
    await db.update(users).set({ role: "admin" }).where(eq(users.id, account.userId));
    const rows = await countRows(account);

    const response = await post("delete-user", { password }, account);

    assert.equal(response.status, 409);
    assert.match((await response.json()).message, /^Administrators cannot delete/);
    assert.deepEqual(await countRows(account), rows);
  });

  it("refuses while the account is referenced by someone else's listing", async () => {
    const neighbour = await createAccount();
    const leaveReference = {
      photo: (userId: string) =>
        db
          .insert(listingImages)
          .values({ listingId: neighbour.listingId, uploadedByUserId: userId }),
      edit: (userId: string) =>
        db
          .update(listings)
          .set({ updatedByUserId: userId })
          .where(eq(listings.id, neighbour.listingId)),
    };
    for (const leave of Object.values(leaveReference)) {
      const account = await createAccount();
      await leave(account.userId);
      const rows = await countRows(account);
      const neighbourRows = await countRows(neighbour);

      const response = await post("delete-user", { password }, account);

      assert.equal(response.status, 409);
      assert.match((await response.json()).message, /Contact an administrator/);
      assert.deepEqual(await countRows(account), rows);
      assert.deepEqual(await countRows(neighbour), neighbourRows);
    }
  });
});
