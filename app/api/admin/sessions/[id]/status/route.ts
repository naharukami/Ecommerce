import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { SessionStatus } from "@prisma/client";
import { notifySessionStatusChange, safeNotify } from "@/lib/notifications";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { status } = await request.json();

    if (!status) {
      return NextResponse.json({ message: "Status is required" }, { status: 400 });
    }

    const sessionId = parseInt(id);
    if (isNaN(sessionId)) {
      return NextResponse.json({ message: "Invalid session ID" }, { status: 400 });
    }

    const tutoringSession = await prisma.tutoring_sessions.findUnique({
      where: { id: sessionId },
      include: { listing: { select: { subject_name: true } } },
    });

    if (!tutoringSession) {
      return NextResponse.json({ message: "Session not found" }, { status: 404 });
    }

    const newStatus = status as SessionStatus;

    await prisma.tutoring_sessions.update({
      where: { id: sessionId },
      data: { status: newStatus },
    });

    if (tutoringSession.status !== newStatus) {
      await safeNotify(() =>
        notifySessionStatusChange({
          sessionId,
          studentId: tutoringSession.student_id,
          tutorId: tutoringSession.tutor_id,
          subjectName: tutoringSession.listing.subject_name,
          previousStatus: tutoringSession.status,
          newStatus,
          actorRole: "admin",
        }),
      );
    }

    return NextResponse.json({ message: "Session status updated successfully" });
  } catch (error) {
    console.error("Update session status error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
