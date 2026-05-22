import type { SessionStatus } from "@prisma/client";

export const SESSION_STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "suspended", label: "Suspended" },
] as const;

export type SessionStatusFilter =
  | (typeof SESSION_STATUS_FILTERS)[number]["value"]
  | SessionStatus;

const FILTER_VALUES = new Set(
  SESSION_STATUS_FILTERS.map((f) => f.value),
);

export function parseSessionStatusFilter(
  value: string | undefined,
): SessionStatusFilter {
  if (!value || !FILTER_VALUES.has(value as SessionStatusFilter)) {
    return "all";
  }
  return value as SessionStatusFilter;
}

export function sessionStatusClassName(status: SessionStatus): string {
  if (status === "approved" || status === "completed") {
    return "bg-green-100 text-green-800";
  }
  if (status === "cancelled") {
    return "bg-red-100 text-red-800";
  }
  if (status === "suspended") {
    return "bg-amber-100 text-amber-800";
  }
  return "bg-yellow-100 text-yellow-800";
}
