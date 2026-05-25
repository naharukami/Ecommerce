import type { Prisma, UserRole } from "@prisma/client";
import prisma from "@/lib/prisma";

export function studentSessionLink(sessionId: number): string {
  return `/sessions/${sessionId}`;
}

export function tutorSessionLink(sessionId: number): string {
  return `/tutor/sessions/${sessionId}`;
}

export function resolveNotificationLink(
  notification: { link: string | null; session_id: number | null },
  role: UserRole,
): string | null {
  if (notification.link) return notification.link;
  if (!notification.session_id) return null;

  if (role === "tutor") return tutorSessionLink(notification.session_id);
  if (role === "student") return studentSessionLink(notification.session_id);
  if (role === "admin") return "/admin/sessions";
  return null;
}

export async function safeNotify(fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (error) {
    console.error("Notification delivery failed:", error);
  }
}

type CreateNotificationOptions = {
  link?: string | null;
  sessionId?: number | null;
  tx?: Prisma.TransactionClient;
};

export async function createNotification(
  userId: number,
  title: string,
  message: string,
  options?: CreateNotificationOptions,
) {
  const client = options?.tx ?? prisma;
  return client.notifications.create({
    data: {
      user_id: userId,
      session_id: options?.sessionId ?? null,
      title: title.slice(0, 100),
      message,
      link: options?.link?.slice(0, 255) ?? null,
    },
  });
}

export async function notifySessionStatusChange(params: {
  sessionId: number;
  studentId: number;
  tutorId: number;
  subjectName: string;
  previousStatus: string;
  newStatus: string;
  actorRole: "student" | "tutor" | "admin";
}) {
  const { sessionId, studentId, tutorId, subjectName, previousStatus, newStatus, actorRole } =
    params;
  const subject = subjectName || "your session";
  const studentLink = studentSessionLink(sessionId);
  const tutorLink = tutorSessionLink(sessionId);
  const sessionOpts = { sessionId };

  if (newStatus === "approved" && previousStatus === "pending") {
    await createNotification(
      studentId,
      "Session approved",
      `Your session request for ${subject} was approved.`,
      { link: studentLink, ...sessionOpts },
    );
    return;
  }

  if (newStatus === "declined") {
    await createNotification(
      studentId,
      "Session declined",
      `Your session request for ${subject} was declined by the tutor.`,
      { link: studentLink, ...sessionOpts },
    );
    return;
  }

  if (newStatus === "cancelled") {
    if (actorRole === "student") {
      await createNotification(
        tutorId,
        "Session cancelled",
        `A student cancelled their session for ${subject}.`,
        { link: tutorLink, ...sessionOpts },
      );
    } else {
      await createNotification(
        studentId,
        "Session cancelled",
        `Your session for ${subject} was cancelled.`,
        { link: studentLink, ...sessionOpts },
      );
    }
    return;
  }

  if (newStatus === "completed") {
    await createNotification(
      studentId,
      "Session completed",
      `Your tutoring session for ${subject} is marked complete. You can leave a review.`,
      { link: studentLink, ...sessionOpts },
    );
    return;
  }

  if (newStatus === "suspended") {
    await Promise.all([
      createNotification(
        studentId,
        "Session suspended",
        `Your session for ${subject} was suspended by an administrator.`,
        { link: studentLink, ...sessionOpts },
      ),
      createNotification(
        tutorId,
        "Session suspended",
        `The session for ${subject} was suspended by an administrator.`,
        { link: tutorLink, ...sessionOpts },
      ),
    ]);
  }
}

export async function notifyNewSessionRequest(params: {
  tutorId: number;
  sessionId: number;
  studentName: string;
  subjectName: string;
}) {
  const { tutorId, sessionId, studentName, subjectName } = params;
  await createNotification(
    tutorId,
    "New session request",
    `${studentName} requested a session for ${subjectName || "your listing"}.`,
    {
      link: tutorSessionLink(sessionId),
      sessionId,
    },
  );
}

export async function notifyTutorApprovalStatus(params: {
  tutorId: number;
  status: "approved" | "rejected" | "pending";
}) {
  const { tutorId, status } = params;

  if (status === "approved") {
    await createNotification(
      tutorId,
      "Profile verified",
      "Your tutor application was approved. You can now create listings and accept sessions.",
      { link: "/tutor/listings/new" },
    );
    return;
  }

  if (status === "rejected") {
    await createNotification(
      tutorId,
      "Application declined",
      "Your tutor application was not approved. Contact support if you have questions.",
      { link: "/tutor/dashboard" },
    );
  }
}

export async function notifyNewReview(params: {
  tutorId: number;
  sessionId: number;
  studentName: string;
  rating: number;
  subjectName: string;
}) {
  const { tutorId, sessionId, studentName, rating, subjectName } = params;
  await createNotification(
    tutorId,
    "New review received",
    `${studentName} left a ${rating}-star review for ${subjectName || "a session"}.`,
    {
      link: tutorSessionLink(sessionId),
      sessionId,
    },
  );
}

export const ADMIN_APPLICATIONS_LINK = "/admin/applications";
export const ADMIN_USERS_LINK = "/admin/users";
export const ADMIN_LISTINGS_LINK = "/admin/listings";

const ADMIN_ACTIVITY_LINKS = [
  ADMIN_APPLICATIONS_LINK,
  ADMIN_USERS_LINK,
  ADMIN_LISTINGS_LINK,
] as const;

export async function getAdminUserIds(): Promise<number[]> {
  const admins = await prisma.users.findMany({
    where: { role: "admin", status: "active" },
    select: { id: true },
  });
  return admins.map((admin) => admin.id);
}

export async function notifyAllAdmins(
  title: string,
  message: string,
  link: string,
) {
  const adminIds = await getAdminUserIds();
  await Promise.all(
    adminIds.map((adminId) =>
      createNotification(adminId, title, message, { link }),
    ),
  );
}

export async function countAdminActivityUnread(adminId: number): Promise<number> {
  return prisma.notifications.count({
    where: {
      user_id: adminId,
      is_read: false,
      link: { in: [...ADMIN_ACTIVITY_LINKS] },
    },
  });
}

export async function notifyAdminsNewRegistration(params: {
  fullName: string;
  role: "student" | "tutor";
}) {
  const { fullName, role } = params;

  if (role === "tutor") {
    await notifyAllAdmins(
      "New tutor application",
      `${fullName} registered as a tutor and is awaiting review.`,
      ADMIN_APPLICATIONS_LINK,
    );
    return;
  }

  await notifyAllAdmins(
    "New account registered",
    `${fullName} registered as a student.`,
    ADMIN_USERS_LINK,
  );
}

export async function notifyAdminsProfileUpdated(params: {
  fullName: string;
  role: "student" | "tutor";
  tutorApplicationPending?: boolean;
}) {
  const { fullName, role, tutorApplicationPending } = params;

  if (role === "tutor") {
    await notifyAllAdmins(
      "Tutor profile updated",
      `${fullName} updated their tutor profile${tutorApplicationPending ? " (application pending review)" : ""}.`,
      tutorApplicationPending ? ADMIN_APPLICATIONS_LINK : ADMIN_USERS_LINK,
    );
    return;
  }

  await notifyAllAdmins(
    "Student profile updated",
    `${fullName} updated their student profile.`,
    ADMIN_USERS_LINK,
  );
}

export async function notifyAdminsNewListing(params: {
  tutorName: string;
  subjectName: string;
}) {
  const { tutorName, subjectName } = params;
  await notifyAllAdmins(
    "New listing posted",
    `${tutorName} created a listing for ${subjectName}.`,
    ADMIN_LISTINGS_LINK,
  );
}
