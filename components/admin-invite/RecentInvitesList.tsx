import verbiage from "@/components/admin-invite/verbiage.json";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { InviteEmailStatusSummary } from "@/components/admin-invite/InviteEmailStatusSummary";
import type { InviteRecord } from "@/components/admin-invite/types";
import { inviteRoleLabels } from "@/components/admin-invite/types";

type RecentInvitesListProps = {
  invites: InviteRecord[];
};

const inviteDateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function RecentInvitesList({ invites }: RecentInvitesListProps) {
  const copy = verbiage.adminInvite.recentInvites;

  return (
    <section className="space-y-3 rounded-lg border bg-card p-4 text-card-foreground">
      <header className="space-y-0.5">
        <h2 className="font-heading text-sm font-semibold text-foreground">{copy.heading}</h2>
      </header>

      {invites.length === 0 ? (
        <EmptyState size="sm">{copy.emptyState}</EmptyState>
      ) : (
        <ul className="space-y-2">
          {invites.map((invite) => (
            <li key={invite.id} className="space-y-2 rounded-md border border-border/70 px-3 py-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-medium text-foreground">{invite.email}</p>
                  <p className="text-xs text-muted-foreground">
                    {inviteDateFormatter.format(new Date(invite.invitedAt))}
                  </p>
                </div>
                <Badge variant="outline">{inviteRoleLabels[invite.role]}</Badge>
              </div>
              {invite.emailStatus && <InviteEmailStatusSummary status={invite.emailStatus} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
