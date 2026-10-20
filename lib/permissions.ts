import type { ManagedUser, Role } from "./api/types";
import type { MessageKey } from "./i18n/en";

// Who can do what. The API checks every permission itself; this file only drives what the
// dashboard shows (the permissions table on the Users page) and which actions it disables.

/** What each role can do, from the project scope (section 2) and the API. */
export const ROLE_PERMISSIONS: { label: MessageKey; roles: Role[] }[] = [
  { label: "users.perm.dashboard", roles: ["staff"] },
  { label: "users.perm.receive", roles: ["staff"] },
  { label: "users.perm.shipments", roles: ["staff"] },
  { label: "users.perm.assign", roles: ["staff"] },
  { label: "users.perm.rates", roles: ["staff"] },
  { label: "users.perm.users", roles: ["staff"] },
  { label: "users.perm.address", roles: ["customer"] },
  { label: "users.perm.request", roles: ["customer"] },
  { label: "users.perm.deliveries", roles: ["driver"] },
  { label: "users.perm.deliver", roles: ["driver"] },
  { label: "users.perm.others", roles: [] },
];

export const ROLES: Role[] = ["staff", "customer", "driver"];

export type UserAction = "ban" | "delete" | "changeRole";

/**
 * Why an action on `target` is not allowed for the logged-in staff member, or null if it is.
 * - Nobody bans, deletes or changes the role of their own account (you could lock yourself out).
 * - The last active staff account can't be banned, deleted or turned into another role
 *   (someone must always be able to run the dashboard).
 * - Customers keep the customer role (they sign up from the app with their own PO box).
 */
export function blockedReason(action: UserAction, target: ManagedUser, users: ManagedUser[], myPhone?: string): MessageKey | null {
  if (myPhone && target.phone === myPhone) return "users.rules.self";
  const activeStaff = users.filter((u) => u.role === "staff" && u.is_active).length;
  if (target.role === "staff" && target.is_active && activeStaff <= 1) return "users.rules.lastStaff";
  if (action === "changeRole" && target.role === "customer") return "users.rules.customerRole";
  return null;
}
