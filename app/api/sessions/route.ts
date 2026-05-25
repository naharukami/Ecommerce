import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import {
  isSessionBeforeMinBookingDay,
  SESSION_DATE_TOO_SOON_MESSAGE,
} from "@/lib/session-datetime";
import {
  ACTIVE_SESSION_STATUSES,
  DUPLICATE_BOOKING_MESSAGE,
  parseSessionTimeForDb,
} from "@/lib/session-booking";
import { notifyNewSessionRequest, safeNotify } from "@/lib/notifications";

export async function GET() {
  const auth = await requireAuth(["student", "tutor", "admin"]);
  if (auth.error) return auth.error;

  try {
    const where =
      auth.session.role === "admin"
        ? {}
        : auth.session.role === "tutor"
          ? { tutor_id: auth.session.id }
          : { student_id: auth.session.id };

    const sessions = await prisma.tutoring_sessions.findMany({
      where,
      include: {
        student: { select: { id: true, full_name: true, email: true } },
        tutor: { select: { id: true, full_name: true, email: true } },
        listing: {
          select: {
            id: true,
            subject_name: true,
            course_code: true,
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json({ sessions });
  } catch (error) {
    console.error("List sessions error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["student"]);
  if (auth.error) return auth.error;

  try {
    const { listing_id, session_date, session_time } = await request.json();

    if (!listing_id || !session_date || !session_time) {
      return NextResponse.json(
        { message: "Listing, session date, and session time are required" },
        { status: 400 },
      );
    }

    if (isSessionBeforeMinBookingDay(String(session_date))) {
      return NextResponse.json(
        { message: SESSION_DATE_TOO_SOON_MESSAGE },
        { status: 400 },
      );
    }

    const listing = await prisma.tutor_listings.findUnique({
      where: { id: Number(listing_id) },
      select: {
        id: true,
        tutor_id: true,
        status: true,
        available_days: true,
        start_time: true,
        end_time: true,
        tutor: {
          select: {
            tutor_profiles: {
              select: {
                status: true,
              },
            },
          },
        },
      },
    });

    if (
      !listing ||
      listing.status !== "active" ||
      listing.tutor.tutor_profiles?.status !== "approved"
    ) {
      return NextResponse.json(
        { message: "Listing not found, inactive, or tutor is not approved" },
        { status: 404 },
      );
    }

    // Server-side validation for available days
    const requestedDate = new Date(session_date);
    const dayOfWeek = requestedDate.toLocaleString("en-US", { weekday: "long" });
    if (!listing.available_days.split(',').includes(dayOfWeek)) {
        return NextResponse.json(
            { message: `The tutor is not available on ${dayOfWeek}s.` },
            { status: 400 }
        );
    }

    // Server-side validation for time range
    const requestedTime = parseSessionTimeForDb(String(session_time)); // This is a Date object (e.g., 1970-01-01THH:mm:00.000Z)

    // Standardize listing start/end times to a common dummy date for time-only comparison
    const standardizedListingStartTime = parseSessionTimeForDb(listing.start_time.toTimeString().substring(0, 5));
    const standardizedListingEndTime = parseSessionTimeForDb(listing.end_time.toTimeString().substring(0, 5));

    // Compare only the time parts, taking midnight-crossing ranges into account
    const isWithinRange = standardizedListingStartTime <= standardizedListingEndTime
      ? (requestedTime >= standardizedListingStartTime && requestedTime <= standardizedListingEndTime)
      : (requestedTime >= standardizedListingStartTime || requestedTime <= standardizedListingEndTime);

    if (!isWithinRange) {
        return NextResponse.json(
            { message: `The tutor is only available between ${standardizedListingStartTime.toTimeString().substring(0, 5)} and ${standardizedListingEndTime.toTimeString().substring(0, 5)}.` },
            { status: 400 }
        );
    }

    // Check if the requested session_date is already booked
    const alreadyBooked = await prisma.tutoring_sessions.findFirst({
        where: {
            listing_id: listing.id,
            session_date: requestedDate,
            status: { in: ["pending", "approved"] },
        },
    });

    if (alreadyBooked) {
        return NextResponse.json(
            { message: "This date and time slot is already booked." },
            { status: 400 }
        );
    }

    const existingBooking = await prisma.tutoring_sessions.findFirst({
      where: {
        student_id: auth.session.id,
        listing_id: listing.id,
        status: { in: ACTIVE_SESSION_STATUSES },
      },
    });

    if (existingBooking) {
      return NextResponse.json(
        { message: DUPLICATE_BOOKING_MESSAGE },
        { status: 409 },
      );
    }

    const session = await prisma.tutoring_sessions.create({
      data: {
        student_id: auth.session.id,
        tutor_id: listing.tutor_id,
        listing_id: listing.id,
        session_date: requestedDate,
        session_time: requestedTime,
        status: "pending",
      },
      include: {
        listing: { select: { subject_name: true } },
        tutor: { select: { id: true, full_name: true, email: true } },
      },
    });

    await safeNotify(() =>
      notifyNewSessionRequest({
        tutorId: listing.tutor_id,
        sessionId: session.id,
        studentName: auth.session.full_name,
        subjectName: session.listing.subject_name,
      }),
    );

    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    console.error("Create session error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
