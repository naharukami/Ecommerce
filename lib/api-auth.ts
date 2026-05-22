import { NextResponse } from "next/server";
import type { UserRole } from "@prisma/client";
import { getSession, type SessionUser } from "@/lib/auth";

type AuthResult =
  | { session: SessionUser; error?: undefined }
  | { session?: undefined; error: NextResponse };

export async function requireAuth(
  roles?: UserRole[],
): Promise<AuthResult> {
  const session = await getSession();

  if (!session) {
    return {
      error: NextResponse.json({ message: "Unauthorized" }, { status: 401 }),
    };
  }

  if (roles && !roles.includes(session.role)) {
    return {
      error: NextResponse.json({ message: "Forbidden" }, { status: 403 }),
    };
  }

  return { session };
}
