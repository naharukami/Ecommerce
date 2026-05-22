import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireAuth(["student", "tutor", "admin"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const sessionId = Number(id);
    if (Number.isNaN(sessionId)) {
      return NextResponse.json({ message: "Invalid ID" }, { status: 400 });
    }

    const session = await prisma.tutoring_sessions.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      return NextResponse.json({ message: "Session not found" }, { status: 404 });
    }

    const isStudent = auth.session.role === "student" && session.student_id === auth.session.id;
    const isTutor = auth.session.role === "tutor" && session.tutor_id === auth.session.id;
    const isAdmin = auth.session.role === "admin";

    if (!isStudent && !isTutor && !isAdmin) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({
      proof_image: session.proof_image,
      proof_notes: session.proof_notes,
    });
  } catch (error) {
    console.error("Fetch proof error:", error);
    return NextResponse.json(
      {
        message: "Internal server error",
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAuth(["tutor"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const sessionId = Number(id);
    if (Number.isNaN(sessionId)) {
      return NextResponse.json({ message: "Invalid ID" }, { status: 400 });
    }

    const session = await prisma.tutoring_sessions.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      return NextResponse.json({ message: "Session not found" }, { status: 404 });
    }

    if (session.tutor_id !== auth.session.id) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { proof_image, proof_notes } = body;

    const updated = await prisma.tutoring_sessions.update({
      where: { id: sessionId },
      data: {
        proof_image: proof_image !== undefined ? proof_image : undefined,
        proof_notes: proof_notes !== undefined ? proof_notes : undefined,
      },
    });

    return NextResponse.json({
      message: "Proof updated successfully",
      proof_image: updated.proof_image,
      proof_notes: updated.proof_notes,
    });
  } catch (error) {
    console.error("Update proof error:", error);
    return NextResponse.json(
      {
        message: "Internal server error",
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}
