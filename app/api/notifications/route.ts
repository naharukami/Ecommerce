import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { resolveNotificationLink } from "@/lib/notifications";

export async function GET() {
  const auth = await requireAuth(["student", "tutor", "admin"]);
  if (auth.error) return auth.error;

  try {
    const [rows, unreadCount] = await Promise.all([
      prisma.notifications.findMany({
        where: { user_id: auth.session.id },
        orderBy: { created_at: "desc" },
        take: 20,
      }),
      prisma.notifications.count({
        where: { user_id: auth.session.id, is_read: false },
      }),
    ]);

    const notifications = rows.map((row) => ({
      ...row,
      link: resolveNotificationLink(row, auth.session.role),
    }));

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    console.error("List notifications error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PATCH() {
  const auth = await requireAuth(["student", "tutor", "admin"]);
  if (auth.error) return auth.error;

  try {
    await prisma.notifications.updateMany({
      where: { user_id: auth.session.id, is_read: false },
      data: { is_read: true },
    });

    return NextResponse.json({ message: "All notifications marked as read" });
  } catch (error) {
    console.error("Mark all notifications read error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
