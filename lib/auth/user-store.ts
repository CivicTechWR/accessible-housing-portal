import type { UserStatus } from "@/db/schema";

export function isUserAllowedToSignIn(status: UserStatus) {
  return status === "active";
}
