import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuth } from "@/lib/api-auth";
import { serializeListing } from "@/lib/serialize";
import { ListingSchema } from "@/lib/validators/listing";
import { notifyAdminsNewListing, safeNotify } from "@/lib/notifications";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const subject = searchParams.get("subject")?.trim();
    const course = searchParams.get("course")?.trim();
    const status = searchParams.get("status") ?? "active";

    const listings = await prisma.tutor_listings.findMany({
      where: {
        status: status === "all" ? undefined : "active",
        tutor: {
          tutor_profiles: {
            status: "approved",
          },
        },
        ...(subject
          ? { subject_name: { contains: subject } }
          : {}),
        ...(course
          ? {
              OR: [
                { course_code: { contains: course } },
                {
                  tutor: {
                    tutor_profiles: { course: { contains: course } },
                  },
                },
              ],
            }
          : {}),
      },
      include: {
        tutor: {
          select: {
            id: true,
            full_name: true,
            email: true,
            tutor_profiles: true,
          },
        },
      },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json({
      listings: listings.map((listing) =>
        serializeListing(listing),
      ),
    });
  } catch (error) {
    console.error("List listings error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(["tutor"]);
  if (auth.error) return auth.error;

  try {
    const tutorProfile = await prisma.tutor_profiles.findUnique({
      where: { user_id: auth.session.id },
      select: { status: true },
    });

    if (!tutorProfile || tutorProfile.status !== "approved") {
      return NextResponse.json(
        { message: "Your tutor application must be approved by an administrator before creating listings." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const validation = ListingSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { message: "Validation failed", errors: validation.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { subject_name, course_code, description, rate_per_hour, available_days, start_time, end_time } = validation.data;

    const dummyDate = '1970-01-01T'; // Use a fixed dummy date
    const formattedStartTime = new Date(`${dummyDate}${start_time}:00Z`);
    const formattedEndTime = new Date(`${dummyDate}${end_time}:00Z`);

    const listing = await prisma.tutor_listings.create({
      data: {
        tutor_id: auth.session.id,
        subject_name,
        course_code: course_code || null,
        description: description || null,
        rate_per_hour: rate_per_hour,
        available_days,
        start_time: formattedStartTime,
        end_time: formattedEndTime,
        status: "active", // New listings are active by default
      },
    });

    await safeNotify(() =>
      notifyAdminsNewListing({
        tutorName: auth.session.full_name,
        subjectName: subject_name,
      }),
    );

    return NextResponse.json(
      { listing: serializeListing(listing) },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create listing error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
