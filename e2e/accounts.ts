import { randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { accounts, userInvites, users } from "../db/schema.ts";
import { E2E_DATABASE_URL, E2E_REVIEW_PASSWORD, type SignedInRole } from "./settings.ts";

const DATABASE_ROLES = { admin: "admin", partner: "partner", searcher: "user" } as const;

export type TestAccount = { email: string; fullName: string; password: string };

/**
 * Adds an active account that no other test uses, so the caller can change its password, sessions
 * and listings. prepare-database.ts can't seed these: the admin-users screenshot lists every account.
 */
export async function createAccount(role: SignedInRole): Promise<TestAccount> {
  const id = randomUUID();
  const account = {
    email: `journey-${role}-${id}@homehub.test`,
    fullName: `Journey ${role} ${id.slice(0, 8)}`,
    password: E2E_REVIEW_PASSWORD,
  };
  const password = await hashPassword(account.password);

  const sql = postgres(E2E_DATABASE_URL, { max: 1 });
  try {
    await drizzle(sql).transaction(async (tx) => {
      await tx.insert(users).values({
        id,
        email: account.email,
        fullName: account.fullName,
        role: DATABASE_ROLES[role],
        status: "active",
        emailVerified: true,
        inviteAcceptedAt: new Date(),
      });
      await tx
        .insert(accounts)
        .values({ userId: id, accountId: id, providerId: "credential", password });
    });
  } finally {
    await sql.end();
  }
  return account;
}

/** Moves every invitation sent to this address past its expiry. Playwright can't move the server's clock. */
export async function expireInvitations(email: string) {
  const sql = postgres(E2E_DATABASE_URL, { max: 1 });
  try {
    await drizzle(sql)
      .update(userInvites)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(userInvites.email, email));
  } finally {
    await sql.end();
  }
}
