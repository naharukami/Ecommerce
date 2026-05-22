import "dotenv/config";
import prisma from "@/lib/prisma";
import { createSessionToken, type SessionUser } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/auth-constants";

export const BASE_URL = "http://localhost:3000";

export const TEST_STUDENT_EMAIL = "test-student@example.com";
export const TEST_TUTOR_EMAIL = "test-tutor@example.com";
export const TEST_ADMIN_EMAIL = "test-admin@example.com";
export const TEST_PASSWORD = "Password123!";

export async function cleanupDb() {
  const testEmails = [TEST_STUDENT_EMAIL, TEST_TUTOR_EMAIL, TEST_ADMIN_EMAIL];

  // Delete tutoring sessions involving test users
  await prisma.tutoring_sessions.deleteMany({
    where: {
      OR: [
        { student: { email: { in: testEmails } } },
        { tutor: { email: { in: testEmails } } },
      ],
    },
  });

  // Delete listings by test users
  await prisma.tutor_listings.deleteMany({
    where: {
      tutor: { email: { in: testEmails } },
    },
  });

  // Delete profiles of test users
  await prisma.student_profiles.deleteMany({
    where: {
      user: { email: { in: testEmails } },
    },
  });
  await prisma.tutor_profiles.deleteMany({
    where: {
      user: { email: { in: testEmails } },
    },
  });

  // Delete test users themselves
  await prisma.users.deleteMany({
    where: {
      email: { in: testEmails },
    },
  });
}

export function getAuthCookieHeader(user: SessionUser): string {
  const token = createSessionToken(user);
  return `${SESSION_COOKIE}=${token}`;
}
