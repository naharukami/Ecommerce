import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireAuth(["admin"]);
  if (auth.error) return auth.error;

  try {
    const [users, listings, sessions] = await Promise.all([
      prisma.users.count(),
      prisma.tutor_listings.count(),
      prisma.tutoring_sessions.count(),
    ]);

    return NextResponse.json({ users, listings, sessions });
  } catch (error) {
    console.error("Admin stats error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
