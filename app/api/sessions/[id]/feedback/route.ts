import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { SessionStatus } from "@prisma/client";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const auth = await requireAuth(["tutor"]); // Only tutors can post feedback
  if (auth.error) return auth.error;

  // Ensure params.id is a string and can be converted to a number
  if (typeof params.id !== 'string') {
    return NextResponse.json(
      { message: "Invalid session ID format" },
      { status: 400 },
    );
  }

  const sessionId = Number(params.id);
  if (Number.isNaN(sessionId)) {
    return NextResponse.json(
      { message: "Invalid session ID" },
      { status: 400 },
    );
  }

  try {
    const { feedback_text, feedback_image_url } = await request.json();

    if (!feedback_text && !feedback_image_url) {
      return NextResponse.json(
        { message: "Feedback text or image URL is required" },
        { status: 400 },
      );
    }

    const session = await prisma.tutoring_sessions.findUnique({
      where: { id: sessionId },
      select: { tutor_id: true, student_id: true, status: true },
    });

    if (!session) {
      return NextResponse.json(
        { message: "Session not found" },
        { status: 404 },
      );
    }

    // Ensure only the session's tutor can update feedback
    if (session.tutor_id !== auth.session.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
    }

    // Optionally, only allow feedback for completed sessions
    if (session.status !== SessionStatus.completed && session.status !== SessionStatus.approved) {
      return NextResponse.json(
        { message: "Feedback can only be provided for approved or completed sessions." },
        { status: 400 },
      );
    }

    const updatedSession = await prisma.tutoring_sessions.update({
      where: { id: sessionId },
      data: {
        feedback_text: feedback_text || null,
        feedback_image_url: feedback_image_url || null,
      },
    });

    return NextResponse.json({ session: updatedSession });
  } catch (error) {
    console.error("Update session feedback error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
