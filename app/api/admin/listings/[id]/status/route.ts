import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { ListingStatus } from "@prisma/client";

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
    const { status } = await request.json();

    if (!status) {
      return NextResponse.json({ message: "Status is required" }, { status: 400 });
    }

    const listingId = parseInt(id);
    if (isNaN(listingId)) {
      return NextResponse.json({ message: "Invalid listing ID" }, { status: 400 });
    }

    const listing = await prisma.tutor_listings.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      return NextResponse.json({ message: "Listing not found" }, { status: 404 });
    }

    await prisma.tutor_listings.update({
      where: { id: listingId },
      data: { status: status as ListingStatus },
    });

    return NextResponse.json({ message: "Listing status updated successfully" });
  } catch (error) {
    console.error("Update listing status error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
