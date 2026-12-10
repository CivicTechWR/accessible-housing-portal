import "server-only";

import { getOptionalSession } from "@/lib/auth/session";
import { fail, succeed, type DomainResult } from "@/lib/http/domain-result";
import { canManageAccounts } from "@/lib/policies/account-policy";

const adminActorBrand = Symbol("AdminActor");

/**
 * Proof that the current request belongs to an active administrator.
 * Only `requireAdminActor` produces this type, so admin repositories and stores
 * that accept it fail compilation if called without a role check.
 */
export type AdminActor = {
  readonly [adminActorBrand]: true;
  readonly userId: string;
  readonly role: "admin";
};

export async function requireAdminActor(): Promise<DomainResult<AdminActor>> {
  const optionalSession = await getOptionalSession();

  if (!optionalSession.session || !optionalSession.authzUser) {
    return fail("unauthorized", "Unauthorized");
  }

  const actor = {
    userId: optionalSession.session.user.id,
    role: optionalSession.authzUser.role,
  };

  if (!canManageAccounts(actor)) {
    return fail("forbidden", "Forbidden");
  }

  return succeed({
    [adminActorBrand]: true,
    userId: actor.userId,
    role: "admin",
  });
}
