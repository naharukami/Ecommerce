import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { UserStatus } from "@prisma/client";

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
    const { status, days } = await request.json();

    if (!status) {
      return NextResponse.json({ message: "Status is required" }, { status: 400 });
    }

    const userId = parseInt(id);
    if (isNaN(userId)) {
      return NextResponse.json({ message: "Invalid user ID" }, { status: 400 });
    }

    const targetUser = await prisma.users.findUnique({
      where: { id: userId },
    });

    if (!targetUser) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    // Prevent admins from deactivating themselves
    if (targetUser.id === session.id && status !== "active") {
      return NextResponse.json(
        { message: "You cannot suspend or deactivate your own admin account." },
        { status: 400 }
      );
    }

    let suspendedUntil = null;
    if (status === "suspended" && days) {
      const date = new Date();
      date.setDate(date.getDate() + parseInt(days));
      suspendedUntil = date;
    }

    await prisma.$transaction(async (tx) => {
      await tx.users.update({
        where: { id: userId },
        data: {
          status: status as UserStatus,
          suspended_until: suspendedUntil,
        },
      });

      // Cascade to listings if user is a tutor
      if (targetUser.role === "tutor") {
        const listingStatus = (status === "active") ? "active" : "suspended";
        await tx.tutor_listings.updateMany({
          where: { tutor_id: userId },
          data: { status: listingStatus },
        });
      }
    });

    return NextResponse.json({ message: "User status updated successfully" });
  } catch (error) {
    console.error("Update user status error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
