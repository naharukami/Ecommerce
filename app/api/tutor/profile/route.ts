import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { notifyAdminsProfileUpdated, safeNotify } from "@/lib/notifications";

export async function GET() {
  const auth = await requireAuth(["tutor"]);
  if (auth.error) return auth.error;

  try {
    const user = await prisma.users.findUnique({
      where: { id: auth.session.id },
      select: {
        id: true,
        full_name: true,
        email: true,
        tutor_profiles: true,
      },
    });

    return NextResponse.json({
      user: user
        ? { full_name: user.full_name, email: user.email }
        : null,
      profile: user?.tutor_profiles ?? null,
    });
  } catch (error) {
    console.error("Get tutor profile error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  const auth = await requireAuth(["tutor"]);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const { full_name, bio, course, year_level, availability } = body;

    if (full_name !== undefined && !String(full_name).trim()) {
      return NextResponse.json(
        { message: "Full name is required" },
        { status: 400 },
      );
    }

    const user = await prisma.users.update({
      where: { id: auth.session.id },
      data: {
        ...(full_name !== undefined ? { full_name: String(full_name).trim() } : {}),
      },
      select: { full_name: true, email: true },
    });

    const profile = await prisma.tutor_profiles.upsert({
      where: { user_id: auth.session.id },
      update: {
        bio: bio ?? null,
        course: course ?? null,
        year_level: year_level ?? null,
        availability: availability ?? null,
      },
      create: {
        user_id: auth.session.id,
        bio: bio ?? null,
        course: course ?? null,
        year_level: year_level ?? null,
        availability: availability ?? null,
      },
    });

    await safeNotify(() =>
      notifyAdminsProfileUpdated({
        fullName: user.full_name,
        role: "tutor",
        tutorApplicationPending: profile.status === "pending",
      }),
    );

    return NextResponse.json({ user, profile });
  } catch (error) {
    console.error("Update tutor profile error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
