import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAuth(["student"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const listingId = Number(id);

    if (Number.isNaN(listingId)) {
      return NextResponse.json({ message: "Invalid listing id" }, { status: 400 });
    }

    const bookedSessions = await prisma.tutoring_sessions.findMany({
      where: {
        listing_id: listingId,
        status: { in: ["pending", "approved"] }, // Consider these as booked
      },
      select: {
        session_date: true,
      },
    });

    const bookedDates = bookedSessions.map(session => session.session_date?.toISOString().split('T')[0]).filter(Boolean);

    return NextResponse.json({ bookedDates });
  } catch (error) {
    console.error("Get booked sessions error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
