import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { findAccountInvites, type AccountInviteRow } from "@/lib/auth/invite-store";
import { getOptionalSession } from "@/lib/auth/session";

import { getAccountInvitesService } from "./account.service";

jest.mock("@/lib/auth/session", () => ({
  getOptionalSession: jest.fn(),
}));

jest.mock("@/lib/auth/invite-service", () => ({
  createInvite: jest.fn(),
}));

jest.mock("@/lib/auth/invite-store", () => ({
  findAccountInvites: jest.fn(),
  findRecentAccountInvites: jest.fn(),
}));

jest.mock("@/lib/accounts/account.repository", () => ({
  findAccountById: jest.fn(),
  findAccounts: jest.fn(),
  findAccountUpdateTarget: jest.fn(),
  updateAccountById: jest.fn(),
  deactivateAccountById: jest.fn(),
}));

const getOptionalSessionMock = jest.mocked(getOptionalSession);
const findAccountInvitesMock = jest.mocked(findAccountInvites);

const USER_ID = "11111111-1111-4111-8111-111111111111";

function mockRoleSession(role: "admin" | "partner" | "user") {
  getOptionalSessionMock.mockResolvedValue({
    session: {
      user: {
        id: USER_ID,
        role,
        status: "active",
        email: `${role}@example.com`,
        emailVerified: true,
        name: "Test User",
        twoFactorEnabled: false,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
      session: {
        id: "session-id",
        userId: USER_ID,
        token: "session-token",
        expiresAt: new Date("2027-01-01"),
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
    },
    authzUser: {
      id: USER_ID,
      email: `${role}@example.com`,
      fullName: "Test User",
      role,
      status: "active",
    },
  } as Awaited<ReturnType<typeof getOptionalSession>>);
}

describe("getAccountInvitesService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejects unauthenticated requests without querying invites", async () => {
    getOptionalSessionMock.mockResolvedValue({ session: null, authzUser: null });

    const result = await getAccountInvitesService();

    expect(result).toEqual({
      ok: false,
      error: { code: "unauthorized", message: "Unauthorized" },
    });
    expect(findAccountInvitesMock).not.toHaveBeenCalled();
  });

  it("rejects non-admin users without querying invites", async () => {
    mockRoleSession("partner");

    const result = await getAccountInvitesService();

    expect(result).toEqual({
      ok: false,
      error: { code: "forbidden", message: "Forbidden" },
    });
    expect(findAccountInvitesMock).not.toHaveBeenCalled();
  });

  it("loads invites with a verified AdminActor for an active admin", async () => {
    mockRoleSession("admin");
    const inviteRow: AccountInviteRow = {
      id: "invite-1",
      email: "new@example.com",
      name: "New User",
      role: "partner",
      organization: null,
      invitedAt: new Date("2026-01-02"),
      expiresAt: new Date("2026-01-09"),
      lifecycle: "pending",
      canResend: true,
      emailStatus: null,
    };
    findAccountInvitesMock.mockResolvedValue([inviteRow]);

    const result = await getAccountInvitesService();

    expect(result).toEqual({ ok: true, value: { data: [inviteRow] } });
    expect(findAccountInvitesMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: USER_ID, role: "admin" }),
    );
  });
});
