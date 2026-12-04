import "server-only";

import { createInvite } from "@/lib/auth/invite-service";
import {
  findAccountInvites,
  findRecentAccountInvites,
  type AccountInviteRow,
} from "@/lib/auth/invite-store";
import { requireAdminActor } from "@/lib/auth/admin-actor";
import { fail, succeed, type DomainResult } from "@/lib/http/domain-result";
import {
  findAccountById,
  findAccounts,
  findAccountUpdateTarget,
  updateAccountById,
  deactivateAccountById,
} from "@/lib/accounts/account.repository";
import {
  accountRoleSpecification,
  accountSearchSpecification,
  accountStatusSpecification,
  andAccountSpecifications,
} from "@/lib/accounts/account.specifications";
import { canDeactivateAccount, canRetainOwnAdminAccess } from "@/lib/policies/account-policy";
import type {
  AccountByIdResponse,
  AccountInviteListResponse,
  AccountListResponse,
  AccountQuery,
  CreateAccountInviteInput,
  CreateAccountResponse,
  DeactivateAccountResponse,
  UpdateAccountInput,
  UpdateAccountResponse,
} from "@/shared/schemas/account-management";

export type { AccountInviteRow } from "@/lib/auth/invite-store";

export async function getAccountsService(
  query: AccountQuery,
): Promise<DomainResult<AccountListResponse>> {
  const actorResult = await requireAdminActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const page = query.page ? Number(query.page) : 1;
  const limit = query.limit ? Number(query.limit) : 20;

  const where = andAccountSpecifications(
    accountRoleSpecification(query.role),
    accountStatusSpecification(query.status),
    accountSearchSpecification(query.search),
  );

  const { total, rows } = await findAccounts(actorResult.value, {
    where,
    page,
    limit,
  });

  return succeed({
    data: rows.map((row) => ({
      ...row,
      inviteAcceptedAt: row.inviteAcceptedAt?.toISOString() ?? null,
      lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  });
}

export async function getAccountInvitesService(): Promise<
  DomainResult<{ data: AccountInviteRow[] }>
> {
  const actorResult = await requireAdminActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const invites = await findAccountInvites(actorResult.value);

  return succeed({ data: invites });
}

export async function getRecentAccountInvitesService(
  limit: number,
): Promise<DomainResult<AccountInviteListResponse>> {
  const actorResult = await requireAdminActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const invites = await findRecentAccountInvites(actorResult.value, limit);

  return succeed({
    data: invites.map((invite) => ({
      id: invite.id,
      email: invite.email,
      name: invite.name,
      role: invite.role,
      organization: invite.organization,
      invitedAt: invite.invitedAt.toISOString(),
      emailStatus: invite.emailStatus,
    })),
  });
}

export async function createAccountService(
  input: CreateAccountInviteInput,
): Promise<DomainResult<CreateAccountResponse>> {
  const actorResult = await requireAdminActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const invite = await createInvite({
    email: input.email,
    fullName: input.name,
    role: input.role,
    organization: input.organization,
    invitedByUserId: actorResult.value.userId,
    sendInviteEmail: input.sendInviteEmail,
  });

  return succeed({
    message: input.sendInviteEmail
      ? "Account invited. The invite email is queued for delivery."
      : "Account invited",
    data: {
      id: invite.userId,
      inviteId: invite.inviteId,
      email: invite.email,
      name: input.name,
      role: input.role,
      organization: invite.organization,
      inviteUrl: invite.inviteUrl,
    },
  });
}

export async function getAccountByIdService(
  accountId: string,
): Promise<DomainResult<AccountByIdResponse>> {
  const actorResult = await requireAdminActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const account = await findAccountById(actorResult.value, accountId);

  if (!account) {
    return fail("not_found", "Account not found");
  }

  return succeed({
    data: {
      ...account,
      inviteAcceptedAt: account.inviteAcceptedAt?.toISOString() ?? null,
      lastLoginAt: account.lastLoginAt?.toISOString() ?? null,
      createdAt: account.createdAt.toISOString(),
      updatedAt: account.updatedAt.toISOString(),
    },
  });
}

export async function updateAccountByIdService(input: {
  accountId: string;
  payload: UpdateAccountInput;
}): Promise<DomainResult<UpdateAccountResponse>> {
  const actorResult = await requireAdminActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  const targetUser = await findAccountUpdateTarget(actorResult.value, input.accountId);

  if (!targetUser) {
    return fail("not_found", "Account not found");
  }

  const nextRole = input.payload.role ?? targetUser.role;
  const nextStatus = input.payload.status ?? targetUser.status;

  if (
    !canRetainOwnAdminAccess({
      actorUserId: actorResult.value.userId,
      targetUserId: input.accountId,
      nextRole,
      nextStatus,
    })
  ) {
    return fail("conflict", "You cannot remove your own admin access.");
  }

  const updated = await updateAccountById(actorResult.value, {
    accountId: input.accountId,
    name: input.payload.name,
    role: input.payload.role,
    status: input.payload.status,
    organization: input.payload.organization,
  });

  if (!updated.ok) return updated;

  return succeed({
    message: "Account updated",
    data: {
      id: input.accountId,
      ...input.payload,
    },
  });
}

export async function deactivateAccountByIdService(
  accountId: string,
): Promise<DomainResult<DeactivateAccountResponse>> {
  const actorResult = await requireAdminActor();

  if (!actorResult.ok) {
    return actorResult;
  }

  if (
    !canDeactivateAccount({
      actorUserId: actorResult.value.userId,
      targetUserId: accountId,
    })
  ) {
    return fail("conflict", "You cannot deactivate your own admin account.");
  }

  const updated = await deactivateAccountById(actorResult.value, accountId);

  if (!updated.ok) return updated;

  return succeed({
    message: "Account deactivated",
    data: {
      id: accountId,
    },
  });
}
