import type { SessionStatus } from "@prisma/client";

/** Statuses that count as an active booking (blocks another request). */
export const ACTIVE_SESSION_STATUSES: SessionStatus[] = ["pending", "approved"];

export const DUPLICATE_BOOKING_MESSAGE =
  "You already have an active booking for this listing. Check My Sessions or cancel it before booking again.";

export function parseSessionTimeForDb(sessionTime: string): Date {
  return new Date(`1970-01-01T${sessionTime}`);
}
