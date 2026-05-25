/**
 * One-time backfill for notifications created before session_id/link were stored.
 * Run: npx tsx scripts/backfill-notification-links.ts
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import {
  resolveNotificationLink,
  studentSessionLink,
  tutorSessionLink,
} from "@/lib/notifications";

async function main() {
  const rows = await prisma.notifications.findMany({
    where: {
      OR: [{ link: null }, { session_id: null }],
    },
    include: {
      user: { select: { role: true } },
    },
  });

  let updated = 0;

  for (const row of rows) {
    let sessionId = row.session_id;
    let link = row.link;

    if (!sessionId) {
      if (row.title === "Session approved" || row.title === "Session completed") {
        const session = await prisma.tutoring_sessions.findFirst({
          where: { student_id: row.user_id },
          orderBy: { created_at: "desc" },
        });
        sessionId = session?.id ?? null;
      } else if (row.title === "New session request") {
        const session = await prisma.tutoring_sessions.findFirst({
          where: { tutor_id: row.user_id, status: "pending" },
          orderBy: { created_at: "desc" },
        });
        sessionId = session?.id ?? null;
      } else if (
        row.title === "Session cancelled" ||
        row.title === "Session suspended"
      ) {
        const session = await prisma.tutoring_sessions.findFirst({
          where:
            row.user.role === "student"
              ? { student_id: row.user_id }
              : { tutor_id: row.user_id },
          orderBy: { created_at: "desc" },
        });
        sessionId = session?.id ?? null;
      }
    }

    if (sessionId && !link) {
      link =
        row.user.role === "tutor"
          ? tutorSessionLink(sessionId)
          : row.user.role === "student"
            ? studentSessionLink(sessionId)
            : resolveNotificationLink(
                { link: null, session_id: sessionId },
                row.user.role,
              );
    }

    if (sessionId !== row.session_id || link !== row.link) {
      await prisma.notifications.update({
        where: { id: row.id },
        data: { session_id: sessionId, link },
      });
      updated++;
    }
  }

  console.log(`Backfilled ${updated} notification(s).`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
