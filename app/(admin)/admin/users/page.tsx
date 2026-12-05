import type { Metadata } from "next";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon } from "@hugeicons/core-free-icons";

import { AccountTableColumns } from "@/components/admin-users/AccountTableColumns";
import { AdminInviteActions } from "@/components/admin-users/AdminInviteActions";
import { UserDirectory } from "@/components/admin-users/UserDirectory";
import { formatAccountDate } from "@/components/admin-users/account-display";
import { RoleLabel } from "@/components/admin-invite/RoleLabel";
import { InviteEmailStatusSummary } from "@/components/admin-invite/InviteEmailStatusSummary";
import {
  AppPageShell,
  PageHeader,
  PageMessage,
  pageWidths,
} from "@/components/page-shell/AppPageShell";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge, type StatusTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  getAccountInvitesService,
  getAccountsService,
  type AccountInviteRow,
} from "@/lib/accounts/account.service";
import { cn } from "@/lib/utils";
import type { AccountListResponse } from "@/shared/schemas/account-management";
import { OrganizationLine } from "@/components/admin-users/OrganizationLine";

export const metadata: Metadata = {
  title: "Users",
};

export const dynamic = "force-dynamic";

const pageLimit = 100;

async function getAllAccounts() {
  const firstPageResult = await getAccountsService({
    page: "1",
    limit: pageLimit.toString(),
  });

  if (!firstPageResult.ok) {
    return firstPageResult;
  }

  const firstPage = firstPageResult.value;

  if (firstPage.pagination.totalPages <= 1) {
    return {
      ok: true as const,
      value: firstPage,
    };
  }

  const remainingPages = await Promise.all(
    Array.from({ length: firstPage.pagination.totalPages - 1 }, (_, index) =>
      getAccountsService({
        page: (index + 2).toString(),
        limit: pageLimit.toString(),
      }),
    ),
  );

  const failedPage = remainingPages.find((result) => !result.ok);

  if (failedPage && !failedPage.ok) {
    return failedPage;
  }

  const data = [
    ...firstPage.data,
    ...remainingPages.flatMap((result) => (result.ok ? result.value.data : [])),
  ];

  return {
    ok: true as const,
    value: {
      data,
      pagination: {
        ...firstPage.pagination,
        limit: data.length,
      },
    } satisfies AccountListResponse,
  };
}

const inviteLifecycle: Record<AccountInviteRow["lifecycle"], { label: string; tone: StatusTone }> =
  {
    // The same word the All users table uses for the account the invite created.
    pending: { label: "Invited", tone: "warning" },
    accepted: { label: "Accepted", tone: "success" },
    expired: { label: "Expired", tone: "neutral" },
    revoked: { label: "Revoked", tone: "neutral" },
  };

function InviteStatus({ lifecycle }: { lifecycle: AccountInviteRow["lifecycle"] }) {
  const { label, tone } = inviteLifecycle[lifecycle];
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}

function DateText({ value }: { value: Date }) {
  const date = formatAccountDate(value);
  return (
    <span className="whitespace-nowrap" title={date.full}>
      {date.short}
    </span>
  );
}

function SectionHeading({ id, title, count }: { id: string; title: string; count: number }) {
  return (
    <h2 id={id} className="flex items-center gap-2 text-lg">
      {title}
      <Badge variant="secondary">{count}</Badge>
    </h2>
  );
}

function Invitations({ invites }: { invites: AccountInviteRow[] }) {
  if (invites.length === 0) {
    return (
      <Card className="py-0">
        <EmptyState className="border-0">No invitations found.</EmptyState>
      </Card>
    );
  }

  return (
    <Card className="gap-0 py-0">
      <div className="hidden lg:block">
        <table className="w-full table-fixed border-collapse text-left text-sm">
          <caption className="sr-only">Invitations</caption>
          <AccountTableColumns />
          <thead className="border-b bg-muted text-sm font-medium text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Invitee</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Invited</th>
              <th className="px-4 py-3">Expires</th>
              <th className="px-4 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {invites.map((invite) => (
              <tr key={invite.id} className="align-top">
                <td className="px-4 py-3.5">
                  {/* One line each, like the All users table, so nothing breaks at a hyphen. */}
                  <p className="truncate font-medium text-foreground" title={invite.name}>
                    {invite.name}
                  </p>
                  <p className="truncate text-sm text-muted-foreground" title={invite.email}>
                    {invite.email}
                  </p>
                  {invite.organization ? (
                    <OrganizationLine organization={invite.organization} className="mt-0.5" />
                  ) : null}
                </td>
                <td className="px-4 py-3.5">
                  <RoleLabel role={invite.role} />
                </td>
                <td className="space-y-1.5 px-4 py-3.5">
                  <InviteStatus lifecycle={invite.lifecycle} />
                  {invite.emailStatus && (
                    <InviteEmailStatusSummary status={invite.emailStatus} compact />
                  )}
                </td>
                <td className="px-4 py-3.5 text-muted-foreground">
                  <DateText value={invite.invitedAt} />
                </td>
                <td className="px-4 py-3.5 text-muted-foreground">
                  <DateText value={invite.expiresAt} />
                </td>
                <td className="py-2.5 pr-3 text-right">
                  <AdminInviteActions
                    inviteId={invite.id}
                    inviteeLabel={invite.name || invite.email}
                    available={invite.lifecycle === "pending" && invite.canResend}
                    canResend={invite.canResend}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y lg:hidden">
        {invites.map((invite) => (
          <li key={invite.id} className="flex min-w-0 items-start gap-3 p-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="truncate font-medium text-foreground">{invite.name}</p>
              <p className="text-sm [overflow-wrap:anywhere] text-muted-foreground">
                {invite.email}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                <RoleLabel role={invite.role} />
                <InviteStatus lifecycle={invite.lifecycle} />
              </div>
              {invite.emailStatus && (
                <InviteEmailStatusSummary status={invite.emailStatus} compact />
              )}
              <p className="text-sm text-muted-foreground">
                {/* Each half stays whole, so a wrapped line starts with "Expires". */}
                <span className="whitespace-nowrap">
                  Invited <DateText value={invite.invitedAt} /> ·
                </span>{" "}
                <span className="whitespace-nowrap">
                  Expires <DateText value={invite.expiresAt} />
                </span>
              </p>
            </div>
            <AdminInviteActions
              inviteId={invite.id}
              inviteeLabel={invite.name || invite.email}
              available={invite.lifecycle === "pending" && invite.canResend}
              canResend={invite.canResend}
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default async function AdminUsersPage() {
  const [accountsResult, invitesResult] = await Promise.all([
    getAllAccounts(),
    getAccountInvitesService(),
  ]);

  if (!accountsResult.ok) {
    return <PageMessage title="Unable to load users">{accountsResult.error.message}</PageMessage>;
  }

  if (!invitesResult.ok) {
    return <PageMessage title="Unable to load users">{invitesResult.error.message}</PageMessage>;
  }

  const invites = invitesResult.value.data;
  const allAccounts = accountsResult.value.data;
  // Someone who hasn't accepted an invitation is listed once, under Invitations.
  const invitedEmails = new Set(invites.map((invite) => invite.email.toLowerCase()));
  const isListedAsInvite = (account: (typeof allAccounts)[number]) =>
    account.status === "invited" &&
    account.email !== null &&
    invitedEmails.has(account.email.toLowerCase());
  const accounts = allAccounts.filter((account) => !isListedAsInvite(account));
  const hasHiddenInvitees = accounts.length < allAccounts.length;
  const hasInvitedAccounts = accounts.some((account) => account.status === "invited");
  const directoryNote = hasInvitedAccounts
    ? "Includes people who haven't accepted their invite yet."
    : hasHiddenInvitees
      ? "People who haven't accepted their invite yet are under Invitations."
      : null;

  return (
    <AppPageShell>
      <div className={cn("mx-auto space-y-8", pageWidths.content)}>
        <PageHeader
          title="Users"
          description="Review portal accounts, their access levels and recent activity."
          actions={
            <Button asChild>
              <Link href="/admin/invite">
                <HugeiconsIcon
                  icon={Add01Icon}
                  strokeWidth={2}
                  data-icon="inline-start"
                  aria-hidden
                />
                Invite user
              </Link>
            </Button>
          }
        />

        <section className="space-y-3" aria-labelledby="invitations-heading">
          <SectionHeading id="invitations-heading" title="Invitations" count={invites.length} />
          <Invitations invites={invites} />
        </section>

        <section
          className="space-y-3"
          aria-labelledby="directory-heading"
          aria-describedby={directoryNote ? "directory-note" : undefined}
        >
          <div className="space-y-1">
            <SectionHeading id="directory-heading" title="All users" count={accounts.length} />
            {directoryNote ? (
              <p id="directory-note" className="text-sm text-muted-foreground">
                {directoryNote}
              </p>
            ) : null}
          </div>
          <UserDirectory accounts={accounts} />
        </section>
      </div>
    </AppPageShell>
  );
}
