import { cookies } from "next/headers";
import crypto from "crypto";
import type { UserRole } from "@prisma/client";
import { SESSION_COOKIE } from "@/lib/auth-constants";
import prisma from "@/lib/prisma";

export { SESSION_COOKIE };

export type SessionUser = {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
};

function getSecret(): string {
  return process.env.SESSION_SECRET ?? "dev-secret-change-in-production";
}

export function createSessionToken(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify(user)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function parseSessionToken(token: string): SessionUser | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("base64url");

  if (sig !== expected) return null;

  try {
    return JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as SessionUser;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return parseSessionToken(token);
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, createSessionToken(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  try {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE);
  } catch (error) {
    // Silently catch and log as warning since Server Components cannot delete cookies during render
    console.warn("Failed to clear session cookie in this context:", error);
  }
}

export async function verifySession(): Promise<SessionUser | null> {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.users.findUnique({
    where: { id: session.id },
    select: { status: true, suspended_until: true },
  });

  if (!user || user.status === "deactivated") {
    await clearSessionCookie();
    return null;
  }

  if (user.status === "suspended") {
    const now = new Date();
    if (user.suspended_until && user.suspended_until <= now) {
      // Auto-reactivate
      await prisma.$transaction(async (tx) => {
        await tx.users.update({
          where: { id: session.id },
          data: { status: "active", suspended_until: null },
        });

        const userInfo = await tx.users.findUnique({
          where: { id: session.id },
          select: { role: true },
        });

        if (userInfo?.role === "tutor") {
          await tx.tutor_listings.updateMany({
            where: { tutor_id: session.id },
            data: { status: "active" },
          });
        }
      });
    } else {
      await clearSessionCookie();
      return null;
    }
  }

  return session;
}

export function getDashboardPath(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "tutor":
      return "/tutor/dashboard";
    default:
      return "/tutors";
  }
}
