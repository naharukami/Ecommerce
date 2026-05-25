import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { RegisterSchema } from "@/lib/validators/auth";
import { notifyAdminsNewRegistration, safeNotify } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validation = RegisterSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { message: "Validation failed", errors: validation.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { full_name, email, password, role } = validation.data;

    const existingUser = await prisma.users.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: "User with this email already exists" },
        { status: 409 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.users.create({
      data: {
        full_name,
        email,
        password: hashedPassword,
        role: role,
      },
    });

    if (newUser.role === "tutor") {
      await prisma.tutor_profiles.create({
        data: { user_id: newUser.id },
      });
    } else if (newUser.role === "student") {
      await prisma.student_profiles.create({
        data: { user_id: newUser.id },
      });
    }

    if (newUser.role === "student" || newUser.role === "tutor") {
      const role = newUser.role as "student" | "tutor";
      await safeNotify(() =>
        notifyAdminsNewRegistration({
          fullName: newUser.full_name,
          role,
        }),
      );
    }

    return NextResponse.json(
      {
        message: "User registered successfully",
        user: {
          id: newUser.id,
          full_name: newUser.full_name,
          email: newUser.email,
          role: newUser.role,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
