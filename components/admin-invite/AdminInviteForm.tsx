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
import { Checkbox } from "@/components/ui/checkbox";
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
    <form className="space-y-5" action={action}>
      <div className="space-y-2">
        <Label htmlFor="invite-name">{copy.nameLabel}</Label>
        <Input
          id="invite-name"
          name="name"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={pending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="invite-email">{copy.emailLabel}</Label>
        <Input
          id="invite-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={pending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="invite-organization">{copy.organizationLabel}</Label>
        <Input
          id="invite-organization"
          name="organization"
          autoComplete="organization"
          value={organization}
          onChange={(event) => setOrganization(event.target.value)}
          disabled={pending}
        />
      </div>

      <div className="space-y-2">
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

      <div className="flex items-start gap-3">
        <Checkbox
          id="invite-send-email"
          name="sendInviteEmail"
          defaultChecked
          disabled={pending}
          aria-describedby={hasWelcomeEmail ? "invite-send-email-hint" : undefined}
          className="mt-0.5"
        />
        <div className="space-y-1">
          <Label htmlFor="invite-send-email">
            {hasWelcomeEmail ? "Send onboarding emails" : "Send invitation email"}
          </Label>
          {hasWelcomeEmail && (
            <p id="invite-send-email-hint" className="text-sm text-muted-foreground">
              Everyone except admins receives a welcome email followed by their account invitation.
            </p>
          )}
        </div>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Creating invitation..." : "Create invitation"}
      </Button>
    </form>
  );
}
