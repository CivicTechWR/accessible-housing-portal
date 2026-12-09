import "server-only";

import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  agreementDocumentEnum,
  userAgreementAcceptances,
  userInvites,
  users,
  verifications,
} from "@/db/schema";
import {
  acceptedAgreementVersionsSchema,
  currentAgreementVersions,
} from "@/lib/auth/agreement-versions";
import {
  deleteRecordsBeforeUser,
  findAccountDeletionBlocker,
} from "@/lib/accounts/account-deletion";
import { createAuthDatabaseAdapter } from "@/lib/auth/database-adapter";
import { queueAuthEmail } from "@/lib/auth/email";
import { invitationEmailContext } from "@/lib/auth/invite-context";
import { hashOpaqueToken } from "@/lib/auth/token";
import { siteConfig } from "@/lib/site-config";

type AuthTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function createAuth(
  database: typeof db | AuthTransaction = db,
  backgroundTasks?: NonNullable<BetterAuthOptions["advanced"]>["backgroundTasks"],
) {
  const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32)
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 random characters.");
  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.BETTER_AUTH_URL || new URL(baseURL).protocol !== "https:")
  )
    throw new Error("BETTER_AUTH_URL must be the public HTTPS origin in production.");
  return betterAuth({
    appName: siteConfig.name,
    baseURL,
    secret,
    trustedOrigins: [new URL(baseURL).origin],
    database: createAuthDatabaseAdapter(database),
    advanced: {
      database: { generateId: "uuid" },
      // Railway's edge sets X-Real-IP. Never fall back to client-supplied forwarding headers.
      ipAddress: { ipAddressHeaders: ["x-real-ip"], ipv6Subnet: 64 },
      backgroundTasks,
    },
    user: {
      fields: { name: "fullName" },
      additionalFields: {
        role: { type: ["admin", "partner", "user"], defaultValue: "user", input: false },
        status: {
          type: ["invited", "active", "suspended", "deactivated"],
          defaultValue: "invited",
          input: false,
        },
      },
      deleteUser: {
        // Deletion spans several tables, so it is only available on the transaction-scoped
        // instance that the route handler creates. The default instance answers 404.
        enabled: database !== db,
        // Better Auth has checked the password by now. Refuse before deleting anything, because
        // the route handler commits refusals.
        beforeDelete: async ({ id }) => {
          const blocker = await findAccountDeletionBlocker(id, database);
          if (blocker) throw new APIError("CONFLICT", { message: blocker });
          await deleteRecordsBeforeUser(id, database);
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: queueAuthEmail,
      onPasswordReset: async ({ user }) => {
        // A successful reset retires every other outstanding reset link for the
        // account. Better Auth consumes only the presented token; siblings would
        // otherwise remain usable and could overwrite the just-set password.
        await database.delete(verifications).where(eq(verifications.value, user.id));
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      // Off so a revoked session or a suspended account stops working on the next request,
      // not when a cached cookie expires.
      cookieCache: { enabled: false },
    },
    verification: { storeIdentifier: "hashed" },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/request-password-reset": { window: 60, max: 3 },
        // Matches Better Auth's built-in limit for /change-password, which also checks a password.
        "/delete-user": { window: 10, max: 3 },
      },
    },
    databaseHooks: {
      verification: {
        create: {
          before: async (verification) => {
            if (invitationEmailContext.getStore())
              return {
                data: {
                  ...verification,
                  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                },
              };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const [user] = await database
              .select({ status: users.status })
              .from(users)
              .where(eq(users.id, session.userId));
            if (user?.status !== "active")
              throw new APIError("FORBIDDEN", {
                message: "This account is not active. Contact an administrator.",
              });
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // Every credential method passes through session creation. Existing sessions
        // must also respect a status change before any account-security operation.
        if (ctx.headers) {
          const session = await getSessionFromCtx(ctx);
          if (session && session.user.status !== "active" && ctx.path !== "/sign-out") {
            throw new APIError("FORBIDDEN", {
              message: "This account is not active. Contact an administrator.",
            });
          }
        }
        if (
          database !== db &&
          ["/two-factor/verify-totp", "/two-factor/verify-backup-code"].includes(ctx.path)
        ) {
          const cookie = ctx.context.createAuthCookie("two_factor");
          const challengeId = await ctx.getSignedCookie(cookie.name, ctx.context.secret);
          const challenge = challengeId
            ? await ctx.context.internalAdapter.findVerificationValue(challengeId)
            : null;
          if (challenge) {
            // Reset and password change delete this challenge under the same lock.
            // Better Auth rechecks it after the lock before creating a session.
            await database
              .select({ id: users.id })
              .from(users)
              .where(eq(users.id, challenge.value))
              .for("update");
          }
        }
        // Without a password, Better Auth would accept a recent sign-in as enough to delete.
        if (ctx.path === "/delete-user" && !ctx.body?.password)
          throw new APIError("BAD_REQUEST", { message: "Enter your current password." });
        if (ctx.path !== "/reset-password") return;
        const token = ctx.body?.token || ctx.query?.token;
        if (typeof token !== "string" || token.length === 0)
          throw new APIError("BAD_REQUEST", { message: "This link is unavailable." });
        const verification = await ctx.context.internalAdapter.findVerificationValue(
          `reset-password:${token}`,
        );
        if (!verification) return;
        const [user] = await database.select().from(users).where(eq(users.id, verification.value));
        const [invite] = await database
          .select()
          .from(userInvites)
          .where(eq(userInvites.tokenHash, hashOpaqueToken(token)));
        if (
          !user ||
          (user.status !== "active" && user.status !== "invited") ||
          (user.status === "invited" && !invite) ||
          (invite &&
            (invite.acceptedAt || invite.expiresAt <= new Date() || user.status !== "invited"))
        ) {
          throw new APIError("BAD_REQUEST", {
            message: "This link is unavailable. Contact an administrator.",
          });
        }
        // Only an invitation activates an account. Ordinary password resets have no invite row.
        if (
          invite &&
          !acceptedAgreementVersionsSchema.safeParse(ctx.body?.agreementVersions).success
        ) {
          throw new APIError("BAD_REQUEST", {
            message:
              "The Community Agreement or Privacy Notice has changed. Reload this page to review and accept the current versions.",
          });
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/change-password") {
          const returnedChange: unknown = ctx.context.returned;
          if (
            typeof returnedChange !== "object" ||
            returnedChange === null ||
            !("user" in returnedChange)
          )
            return;
          const changedUser = returnedChange.user;
          if (
            typeof changedUser !== "object" ||
            changedUser === null ||
            !("id" in changedUser) ||
            typeof changedUser.id !== "string"
          )
            return;
          // Only a successful password change retires outstanding reset links.
          await database.delete(verifications).where(eq(verifications.value, changedUser.id));
          return;
        }
        const returned: unknown = ctx.context.returned;
        if (
          ctx.path !== "/reset-password" ||
          typeof returned !== "object" ||
          returned === null ||
          !("status" in returned) ||
          returned.status !== true
        )
          return;
        const token = ctx.body?.token || ctx.query?.token;
        if (typeof token !== "string" || token.length === 0) return;
        const [target] = await database
          .select({ userId: userInvites.userId })
          .from(userInvites)
          .where(eq(userInvites.tokenHash, hashOpaqueToken(token)));
        if (!target) return;
        await database.transaction(async (tx) => {
          const [user] = await tx
            .select()
            .from(users)
            .where(eq(users.id, target.userId))
            .for("update");
          const [invite] = await tx
            .select()
            .from(userInvites)
            .where(eq(userInvites.tokenHash, hashOpaqueToken(token)));
          if (
            !user ||
            user.status !== "invited" ||
            user.inviteAcceptedAt ||
            !invite ||
            invite.acceptedAt ||
            invite.expiresAt <= new Date()
          ) {
            throw new APIError("BAD_REQUEST", {
              message: "This invitation is no longer available. Request a new invitation.",
            });
          }
          await tx
            .update(users)
            .set({ status: "active", emailVerified: true, inviteAcceptedAt: new Date() })
            .where(eq(users.id, user.id));
          await tx
            .update(userInvites)
            .set({ acceptedAt: new Date(), sealedUrl: null })
            .where(eq(userInvites.id, invite.id));
          // The before hook rejected any request whose versions were not the current ones.
          await tx.insert(userAgreementAcceptances).values(
            agreementDocumentEnum.enumValues.map((document) => ({
              userId: user.id,
              document,
              version: currentAgreementVersions[document],
            })),
          );
        });
      }),
    },
    plugins: [
      twoFactor({ issuer: siteConfig.name }),
      passkey({
        rpID: new URL(baseURL).hostname,
        rpName: siteConfig.name,
        origin: new URL(baseURL).origin,
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
        registration: {
          afterVerification: async ({ verification }) => {
            if (!verification.registrationInfo?.userVerified)
              throw new APIError("BAD_REQUEST", {
                message: "Use a passkey that verifies your screen lock or biometrics.",
              });
          },
        },
        authentication: {
          afterVerification: async ({ verification }) => {
            if (!verification.authenticationInfo.userVerified)
              throw new APIError("UNAUTHORIZED", {
                message: "Verify your screen lock or biometrics to sign in.",
              });
          },
        },
      }),
      {
        id: "login-activity",
        hooks: {
          after: [
            {
              matcher: (ctx) =>
                [
                  "/sign-in/email",
                  "/passkey/verify-authentication",
                  "/two-factor/verify-totp",
                  "/two-factor/verify-backup-code",
                ].includes(ctx.path ?? ""),
              handler: createAuthMiddleware(async (ctx) => {
                const signedIn = ctx.context.newSession;
                if (signedIn)
                  await database
                    .update(users)
                    .set({ lastLoginAt: new Date() })
                    .where(eq(users.id, signedIn.user.id));
              }),
            },
          ],
        },
      },
      nextCookies(),
    ],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

// Next.js evaluates route modules during builds, before runtime secrets are available.
export const auth = new Proxy({} as ReturnType<typeof createAuth>, {
  has(_target, property) {
    instance ??= createAuth();
    return Reflect.has(instance, property);
  },
  get(_target, property) {
    instance ??= createAuth();
    return Reflect.get(instance, property);
  },
});
