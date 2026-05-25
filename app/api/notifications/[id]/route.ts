import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["student", "tutor", "admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const notificationId = Number(id);
    if (Number.isNaN(notificationId)) {
      return NextResponse.json({ message: "Invalid ID" }, { status: 400 });
    }

    const existing = await prisma.notifications.findUnique({
      where: { id: notificationId },
    });

    if (!existing || existing.user_id !== auth.session.id) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const notification = await prisma.notifications.update({
      where: { id: notificationId },
      data: { is_read: true },
    });

    return NextResponse.json({ notification });
  } catch (error) {
    console.error("Mark notification read error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
