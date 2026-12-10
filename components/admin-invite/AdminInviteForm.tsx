import { useActionState, useEffect, useState } from "react";

import { sendAdminInviteAction, type SendAdminInviteActionState } from "@/app/admin/invite/actions";
import verbiage from "@/components/admin-invite/verbiage.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  defaultInviteRole,
  inviteRoleOptions,
  type InviteRole,
  type InviteActionResult,
} from "@/components/admin-invite/types";

const initialState: SendAdminInviteActionState = {
  status: "idle",
  message: "",
};

type AdminInviteFormProps = {
  /** Whether the site sends a welcome email before the invitation. */
  hasWelcomeEmail: boolean;
  onResult: (result: InviteActionResult) => void;
};

export function AdminInviteForm({ hasWelcomeEmail, onResult }: AdminInviteFormProps) {
  const copy = verbiage.adminInvite.fields;
  const [state, action, pending] = useActionState(sendAdminInviteAction, initialState);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InviteRole>(defaultInviteRole);
  const [organization, setOrganization] = useState("");

  useEffect(() => {
    if (state.status === "idle") {
      return;
    }

    onResult(state);

    if (state.status !== "error") {
      setName("");
      setEmail("");
      setOrganization("");
    }
  }, [onResult, state]);

  return (
    <form className="space-y-4" action={action}>
      <div className="space-y-1.5">
        <Label htmlFor="invite-name">{copy.nameLabel}</Label>
        <Input
          id="invite-name"
          name="name"
          autoComplete="name"
          required
          placeholder={copy.namePlaceholder}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={pending}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="invite-email">{copy.emailLabel}</Label>
        <Input
          id="invite-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder={copy.emailPlaceholder}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={pending}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="invite-organization">{copy.organizationLabel}</Label>
        <Input
          id="invite-organization"
          name="organization"
          autoComplete="organization"
          placeholder={copy.organizationPlaceholder}
          value={organization}
          onChange={(event) => setOrganization(event.target.value)}
          disabled={pending}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="invite-role">{copy.roleLabel}</Label>
        <input type="hidden" name="role" value={role} />
        <Select
          value={role}
          onValueChange={(nextRole) => setRole(nextRole as InviteRole)}
          disabled={pending}
        >
          <SelectTrigger id="invite-role" className="w-full justify-between">
            <SelectValue placeholder={copy.rolePlaceholder} />
          </SelectTrigger>
          <SelectContent>
            {inviteRoleOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="sendInviteEmail" defaultChecked disabled={pending} />
          {hasWelcomeEmail ? "Send onboarding emails" : "Send invitation email"}
        </label>
        {hasWelcomeEmail ? (
          <p className="text-xs text-muted-foreground">
            Everyone except admins receives a welcome email followed by their account invitation.
          </p>
        ) : null}
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Creating invitation..." : "Create invitation"}
        </Button>
      </div>
    </form>
  );
}
