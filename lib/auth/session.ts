import "server-only";

import { NextResponse } from "next/server";
import { cache } from "react";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { isUserAllowedToSignIn } from "@/lib/auth/user-store";

async function readSession() {
  const requestHeaders = await headers();
  return auth.api.getSession({ headers: requestHeaders });
}

type SessionErrorBody = {
  message: string;
};

type AuthSession = NonNullable<Awaited<ReturnType<typeof readSession>>>;
type AuthorizedUser = Pick<AuthSession["user"], "id" | "role" | "status">;

type SessionGuardResult =
  | {
      response: NextResponse<SessionErrorBody>;
      session: null;
      authzUser: null;
    }
  | {
      response: null;
      session: AuthSession;
      authzUser: AuthorizedUser;
    };

type OptionalSessionResult = {
  session: AuthSession | null;
  authzUser: AuthorizedUser | null;
};

/**
 * The header, layout, page and services of one page each need the session, so `cache` shares a
 * single lookup between them. It lasts for one server render. Route handlers and server actions
 * always look the session up again.
 *
 * Role and status come from the user row that Better Auth reads with the session. That row is
 * current only while `session.cookieCache` stays disabled in lib/auth.ts. If it is enabled, read
 * the role and status from the database here.
 */
export const getOptionalSession = cache(async () => {
  const session = await readSession();

  if (!session?.user?.id) {
    return {
      session: null,
      authzUser: null,
    } satisfies OptionalSessionResult;
  }

  const { id, role, status } = session.user;

  if (!isUserAllowedToSignIn(status)) {
    return {
      session: null,
      authzUser: null,
    } satisfies OptionalSessionResult;
  }

  return {
    session,
    authzUser: { id, role, status },
  } satisfies OptionalSessionResult;
});

export async function requireSession() {
  const optionalSession = await getOptionalSession();

  if (!optionalSession.session || !optionalSession.authzUser) {
    return {
      response: NextResponse.json<SessionErrorBody>({ message: "Unauthorized" }, { status: 401 }),
      session: null,
      authzUser: null,
    } satisfies SessionGuardResult;
  }

  return {
    response: null,
    session: optionalSession.session,
    authzUser: optionalSession.authzUser,
  } satisfies SessionGuardResult;
}

export async function requireListingWriteSession() {
  const result = await requireSession();

  if (result.response) {
    return result;
  }

  if (result.authzUser?.role !== "admin" && result.authzUser?.role !== "partner") {
    return {
      response: NextResponse.json<SessionErrorBody>({ message: "Forbidden" }, { status: 403 }),
      session: null,
      authzUser: null,
    } satisfies SessionGuardResult;
  }

  return result;
}
