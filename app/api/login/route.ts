import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { setSessionCookie, getDashboardPath } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { message: "Missing required fields" },
        { status: 400 },
      );
    }

    const user = await prisma.users.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 },
      );
    }

    // Check account status
    if (user.status === "suspended") {
      const now = new Date();
      if (user.suspended_until && user.suspended_until <= now) {
        // Auto-reactivate if suspension expired
        await prisma.$transaction(async (tx) => {
          await tx.users.update({
            where: { id: user.id },
            data: { status: "active", suspended_until: null },
          });

          if (user.role === "tutor") {
            await tx.tutor_listings.updateMany({
              where: { tutor_id: user.id },
              data: { status: "active" },
            });
          }
        });
      } else {
        const dateStr = user.suspended_until 
          ? ` until ${user.suspended_until.toLocaleDateString()}` 
          : "";
        return NextResponse.json(
          { message: `Your account is suspended${dateStr}. Please contact support.` },
          { status: 403 },
        );
      }
    } else if (user.status === "deactivated") {
      return NextResponse.json(
        { message: "Your account has been deactivated. Please contact support." },
        { status: 403 },
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 },
      );
    }

    const sessionUser = {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
    };

    await setSessionCookie(sessionUser);

    return NextResponse.json({
      message: "Login successful",
      user: sessionUser,
      redirectTo: getDashboardPath(user.role),
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
