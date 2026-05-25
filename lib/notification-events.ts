export const NOTIFICATIONS_UPDATED_EVENT = "tutoroo:notifications-updated";

export function dispatchNotificationsUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
  }
}
