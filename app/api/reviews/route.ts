import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { SessionStatus } from "@prisma/client";
import { notifyNewReview, safeNotify } from "@/lib/notifications";

export async function POST(request: Request) {
  const auth = await requireAuth(["student"]);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const { session_id, rating, comment } = body;

    // Validate parameters
    const sessionId = Number(session_id);
    const ratingInt = Number(rating);

    if (Number.isNaN(sessionId) || Number.isNaN(ratingInt)) {
      return NextResponse.json(
        { message: "Invalid session ID or rating format." },
        { status: 400 },
      );
    }

    if (ratingInt < 1 || ratingInt > 5 || !Number.isInteger(ratingInt)) {
      return NextResponse.json(
        { message: "Rating must be an integer between 1 and 5." },
        { status: 400 },
      );
    }

    // Verify tutoring session
    const session = await prisma.tutoring_sessions.findUnique({
      where: { id: sessionId },
      include: {
        review: true,
        listing: { select: { subject_name: true } },
      },
    });

    if (!session) {
      return NextResponse.json(
        { message: "Tutoring session not found." },
        { status: 404 },
      );
    }

    // Ensure session belongs to the student
    if (session.student_id !== auth.session.id) {
      return NextResponse.json(
        { message: "You are not authorized to review this session." },
        { status: 403 },
      );
    }

    // Ensure session is completed
    if (session.status !== SessionStatus.completed) {
      return NextResponse.json(
        { message: "Reviews can only be submitted for completed sessions." },
        { status: 400 },
      );
    }

    // Ensure session doesn't already have a review
    if (session.review) {
      return NextResponse.json(
        { message: "You have already submitted a review for this session." },
        { status: 400 },
      );
    }

    // Create the review
    const review = await prisma.reviews.create({
      data: {
        session_id: sessionId,
        rating: ratingInt,
        comment: comment ? String(comment).trim() : null,
      },
    });

    await safeNotify(() =>
      notifyNewReview({
        tutorId: session.tutor_id,
        sessionId,
        studentName: auth.session.full_name,
        rating: ratingInt,
        subjectName: session.listing.subject_name,
      }),
    );

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error("Create review error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
