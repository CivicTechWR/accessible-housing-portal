import "server-only";

import { and, count, desc, eq, isNull, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { sessions, userInvites, users, type UserRole, type UserStatus } from "@/db/schema";
import type { AdminActor } from "@/lib/auth/admin-actor";
import { fail, succeed, type DomainResult } from "@/lib/http/domain-result";

export type AccountListRow = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  organization: string | null;
  status: UserStatus;
  inviteAcceptedAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AccountRecord = AccountListRow;

export type AccountUpdateTarget = {
  id: string;
  role: UserRole;
  status: UserStatus;
};

export async function findAccounts(
  _actor: AdminActor,
  input: { where?: SQL<unknown>; page: number; limit: number },
) {
  const offset = (input.page - 1) * input.limit;

  const totalRows = await db.select({ total: count() }).from(users).where(input.where);
  const total = Number(totalRows[0]?.total ?? 0);

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.fullName,
      role: users.role,
      organization: users.organization,
      status: users.status,
      inviteAcceptedAt: users.inviteAcceptedAt,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(input.where)
    .orderBy(desc(users.createdAt))
    .limit(input.limit)
    .offset(offset);

  return {
    total,
    rows,
  };
}

export async function findAccountById(
  _actor: AdminActor,
  accountId: string,
): Promise<AccountRecord | null> {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.fullName,
      role: users.role,
      organization: users.organization,
      status: users.status,
      inviteAcceptedAt: users.inviteAcceptedAt,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(eq(users.id, accountId))
    .limit(1);

  return user ?? null;
}

export async function findAccountUpdateTarget(
  _actor: AdminActor,
  accountId: string,
): Promise<AccountUpdateTarget | null> {
  const [targetUser] = await db
    .select({
      id: users.id,
      role: users.role,
      status: users.status,
    })
    .from(users)
    .where(eq(users.id, accountId))
    .limit(1);

  return targetUser ?? null;
}

export async function updateAccountById(
  _actor: AdminActor,
  input: {
    accountId: string;
    name?: string;
    role?: UserRole;
    status?: UserStatus;
    organization?: string | null;
  },
): Promise<DomainResult<{ id: string }>> {
  return db.transaction(async (tx) => {
    if (input.status === "invited" || input.status === "active") {
      // Invitation acceptance takes this lock too. Read its result before
      // deciding whether an admin update may keep the account invited or make it active.
      const [user] = await tx
        .select({ status: users.status, inviteAcceptedAt: users.inviteAcceptedAt })
        .from(users)
        .where(eq(users.id, input.accountId))
        .for("update");

      if (!user) return fail("not_found", "Account not found");
      if (input.status === "invited" && user.inviteAcceptedAt) {
        return fail(
          "conflict",
          "This account already accepted its invitation and cannot return to invited. Restore active instead.",
        );
      }
      // Accepting the invitation is what records the person's agreement, so it is the only way
      // an account first becomes active. Saving an account that is already active is unaffected.
      if (input.status === "active" && user.status !== "active" && !user.inviteAcceptedAt) {
        return fail(
          "conflict",
          "This account has not accepted its invitation and cannot be made active. Set it to invited and send a new invitation instead.",
        );
      }
    }

    const [updatedUser] = await tx
      .update(users)
      .set({
        fullName: input.name,
        role: input.role,
        status: input.status,
        organization: input.organization,
      })
      .where(eq(users.id, input.accountId))
      .returning({ id: users.id });

    if (!updatedUser) return fail("not_found", "Account not found");

    if (input.status && input.status !== "active")
      await tx.delete(sessions).where(eq(sessions.userId, input.accountId));
    if (input.status === "suspended" || input.status === "deactivated") {
      await tx
        .update(userInvites)
        .set({ expiresAt: new Date(), revokedAt: new Date(), sealedUrl: null })
        .where(and(eq(userInvites.userId, input.accountId), isNull(userInvites.acceptedAt)));
    }
    return succeed(updatedUser);
  });
}

export async function deactivateAccountById(actor: AdminActor, accountId: string) {
  return updateAccountById(actor, { accountId, status: "deactivated" });
}
