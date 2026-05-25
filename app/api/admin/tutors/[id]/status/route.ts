import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { TutorApprovalStatus } from "@prisma/client";
import { notifyTutorApprovalStatus, safeNotify } from "@/lib/notifications";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const { status } = await request.json();

    if (!status) {
      return NextResponse.json({ message: "Status is required" }, { status: 400 });
    }

    const tutorId = parseInt(id);
    if (isNaN(tutorId)) {
      return NextResponse.json({ message: "Invalid tutor ID" }, { status: 400 });
    }

    const tutorProfile = await prisma.tutor_profiles.findUnique({
      where: { user_id: tutorId },
    });

    if (!tutorProfile) {
      return NextResponse.json({ message: "Tutor profile not found" }, { status: 404 });
    }

    const validStatuses: TutorApprovalStatus[] = ["pending", "approved", "rejected"];
    if (!validStatuses.includes(status as TutorApprovalStatus)) {
      return NextResponse.json({ message: "Invalid approval status" }, { status: 400 });
    }

    const previousStatus = tutorProfile.status;

    await prisma.$transaction(async (tx) => {
      await tx.tutor_profiles.update({
        where: { user_id: tutorId },
        data: { status: status as TutorApprovalStatus },
      });

      if (status === "approved") {
        await tx.users.update({
          where: { id: tutorId },
          data: { role: "tutor" },
        });
      } else {
        await tx.users.update({
          where: { id: tutorId },
          data: { role: "student" },
        });
        await tx.tutor_listings.updateMany({
          where: { tutor_id: tutorId },
          data: { status: "suspended" },
        });
      }
    });

    if (previousStatus !== status && (status === "approved" || status === "rejected")) {
      await safeNotify(() =>
        notifyTutorApprovalStatus({
          tutorId,
          status: status as "approved" | "rejected",
        }),
      );
    }

    return NextResponse.json({
      message: `Tutor application status updated to ${status}`,
    });
  } catch (error) {
    console.error("Update tutor approval status error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
