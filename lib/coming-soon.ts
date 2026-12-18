import type { UserRole } from "@/lib/user-store";

export const COMING_SOON_LAUNCH_ISO = "2027-01-01T00:00:00+07:00";

export function isComingSoonEnabled(now = new Date()): boolean {
  const flag = process.env.KSPORT_COMING_SOON;
  if (flag === "false") return false;
  if (flag === "true") return true;
  return now.getTime() < Date.parse(COMING_SOON_LAUNCH_ISO);
}

export function getComingSoonAllowedRoles(): Set<UserRole> {
  const configured = process.env.KSPORT_COMING_SOON_ALLOWED_ROLES || "admin,btc,editor";
  return new Set(configured.split(",").map((role) => role.trim()).filter(Boolean) as UserRole[]);
}
