import { NextResponse } from "next/server";
import type { SessionStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

const VALID_STATUSES: SessionStatus[] = [
  "pending",
  "approved",
  "completed",
  "cancelled",
];

const STUDENT_CANCELLABLE: SessionStatus[] = ["pending", "approved"];

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["tutor", "admin", "student"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const sessionId = Number(id);
    const { status } = await request.json();

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { message: "Invalid status" },
        { status: 400 },
      );
    }

    const existing = await prisma.tutoring_sessions.findUnique({
      where: { id: sessionId },
    });

    if (!existing) {
      return NextResponse.json({ message: "Session not found" }, { status: 404 });
    }

    if (auth.session.role === "student") {
      if (existing.student_id !== auth.session.id) {
        return NextResponse.json({ message: "Forbidden" }, { status: 403 });
      }

      if (status !== "cancelled") {
        return NextResponse.json(
          { message: "Students can only cancel sessions" },
          { status: 403 },
        );
      }

      if (!STUDENT_CANCELLABLE.includes(existing.status)) {
        return NextResponse.json(
          { message: "This session can no longer be cancelled" },
          { status: 400 },
        );
      }

      const session = await prisma.tutoring_sessions.update({
        where: { id: sessionId },
        data: { status: "cancelled" },
      });

      return NextResponse.json({ session });
    }

    if (auth.session.role === "admin") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    if (
      auth.session.role === "tutor" &&
      existing.tutor_id !== auth.session.id
    ) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const session = await prisma.tutoring_sessions.update({
      where: { id: sessionId },
      data: { status },
    });

    return NextResponse.json({ session });
  } catch (error) {
    console.error("Update session error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
