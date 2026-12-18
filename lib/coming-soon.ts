import type { UserRole } from "@/lib/user-store";

export const COMING_SOON_LAUNCH_ISO = "2027-01-01T00:00:00+07:00";

export function isComingSoonEnabled(): boolean {
  return process.env.KSPORT_COMING_SOON === "true";
}

export function getComingSoonAllowedRoles(): Set<UserRole> {
  const configured = process.env.KSPORT_COMING_SOON_ALLOWED_ROLES || "admin,btc,editor";
  return new Set(configured.split(",").map((role) => role.trim()).filter(Boolean) as UserRole[]);
}
