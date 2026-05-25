import { NextResponse } from "next/server";
import type { SessionStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { notifySessionStatusChange, safeNotify } from "@/lib/notifications";

const VALID_STATUSES: SessionStatus[] = [
  "pending",
  "approved",
  "completed",
  "cancelled",
  "declined",
];

const STUDENT_CANCELLABLE: SessionStatus[] = ["pending", "approved"];

const TUTOR_STATUS_TRANSITIONS: Partial<
  Record<SessionStatus, readonly SessionStatus[]>
> = {
  pending: ["approved", "declined"],
  approved: ["completed", "cancelled"],
};

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["tutor", "admin", "student"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const sessionId = Number(id);
    const { status } = await request.json();

    if (!VALID_STATUSES.includes(status as SessionStatus)) {
      return NextResponse.json(
        { message: "Invalid status" },
        { status: 400 },
      );
    }

    const nextStatus = status as SessionStatus;

    const existing = await prisma.tutoring_sessions.findUnique({
      where: { id: sessionId },
      include: { listing: { select: { subject_name: true } } },
    });

    if (!existing) {
      return NextResponse.json({ message: "Session not found" }, { status: 404 });
    }

    if (auth.session.role === "student") {
      if (existing.student_id !== auth.session.id) {
        return NextResponse.json({ message: "Forbidden" }, { status: 403 });
      }

      if (nextStatus !== "cancelled") {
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

      void safeNotify(() =>
        notifySessionStatusChange({
          sessionId,
          studentId: existing.student_id,
          tutorId: existing.tutor_id,
          subjectName: existing.listing.subject_name,
          previousStatus: existing.status,
          newStatus: "cancelled",
          actorRole: "student",
        }),
      );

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

    if (auth.session.role === "tutor") {
      const allowed = TUTOR_STATUS_TRANSITIONS[existing.status];
      if (!allowed?.includes(nextStatus)) {
        return NextResponse.json(
          { message: "Invalid status change for this session" },
          { status: 400 },
        );
      }

      if (nextStatus === "completed" && !existing.proof_image) {
        return NextResponse.json(
          { message: "You must upload session proceedings (proof screenshot) before completing this session." },
          { status: 400 },
        );
      }
    }

    const session = await prisma.tutoring_sessions.update({
      where: { id: sessionId },
      data: { status: nextStatus },
    });

    if (existing.status !== nextStatus) {
      void safeNotify(() =>
        notifySessionStatusChange({
          sessionId,
          studentId: existing.student_id,
          tutorId: existing.tutor_id,
          subjectName: existing.listing.subject_name,
          previousStatus: existing.status,
          newStatus: nextStatus,
          actorRole: auth.session.role === "tutor" ? "tutor" : "admin",
        }),
      );
    }

    return NextResponse.json({ session });
  } catch (error) {
    console.error("Update session error:", error);
    const message =
      error instanceof Error &&
      error.name === "PrismaClientValidationError" &&
      String(error.message).includes("declined")
        ? "Session status could not be saved. Restart the dev server after running: npx prisma generate"
        : "Internal server error";
    return NextResponse.json({ message }, { status: 500 });
  }
}
