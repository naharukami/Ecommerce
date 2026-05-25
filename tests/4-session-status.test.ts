import "dotenv/config";
import { describe, test, after } from "node:test";
import assert from "node:assert";
import prisma from "@/lib/prisma";
import {
  BASE_URL,
  TEST_STUDENT_EMAIL,
  TEST_TUTOR_EMAIL,
  getAuthCookieHeader,
} from "./test-helper";

// Helper to get a future date that falls on a specific day of the week
function getNextDayOfWeek(dayName: string): Date {
  const resultDate = new Date();
  resultDate.setDate(resultDate.getDate() + 1);
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const targetDay = days.indexOf(dayName);
  while (resultDate.getDay() !== targetDay) {
    resultDate.setDate(resultDate.getDate() + 1);
  }
  return resultDate;
}

describe("4. Session Status Flow", () => {
  after(async () => {
    await prisma.$disconnect();
  });
  test("should prevent student from approving a pending session", async () => {
    const student = await prisma.users.findUnique({
      where: { email: TEST_STUDENT_EMAIL },
    });
    assert.ok(student);

    const session = await prisma.tutoring_sessions.findFirst({
      where: { student_id: student.id, status: "pending" },
    });
    assert.ok(session, "Pending session must exist");

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    const res = await fetch(`${BASE_URL}/api/sessions/${session.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({ status: "approved" }),
    });

    assert.strictEqual(res.status, 403);
    const data = await res.json();
    assert.strictEqual(data.message, "Students can only cancel sessions");
  });

  test("should allow tutor to approve the pending session", async () => {
    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor);

    const session = await prisma.tutoring_sessions.findFirst({
      where: { tutor_id: tutor.id, status: "pending" },
    });
    assert.ok(session);

    const cookie = getAuthCookieHeader({
      id: tutor.id,
      email: tutor.email,
      full_name: tutor.full_name,
      role: tutor.role,
    });

    const res = await fetch(`${BASE_URL}/api/sessions/${session.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({ status: "approved" }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.session.status, "approved");

    // Verify database state updated
    const updatedSession = await prisma.tutoring_sessions.findUnique({
      where: { id: session.id },
    });
    assert.strictEqual(updatedSession?.status, "approved");
  });

  test("should allow tutor to decline a pending session", async () => {
    const student = await prisma.users.findUnique({
      where: { email: TEST_STUDENT_EMAIL },
    });
    assert.ok(student);

    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor);

    const listing = await prisma.tutor_listings.findFirst({
      where: { tutor_id: tutor.id },
    });
    assert.ok(listing);

    const declineSession = await prisma.tutoring_sessions.create({
      data: {
        student_id: student.id,
        tutor_id: tutor.id,
        listing_id: listing.id,
        session_date: getNextDayOfWeek("Thursday"),
        session_time: new Date("1970-01-01T11:00:00Z"),
        status: "pending",
      },
    });

    const cookie = getAuthCookieHeader({
      id: tutor.id,
      email: tutor.email,
      full_name: tutor.full_name,
      role: tutor.role,
    });

    const res = await fetch(`${BASE_URL}/api/sessions/${declineSession.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({ status: "declined" }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.session.status, "declined");

    const declinedDb = await prisma.tutoring_sessions.findUnique({
      where: { id: declineSession.id },
    });
    assert.strictEqual(declinedDb?.status, "declined");
  });

  test("should allow student to cancel a session", async () => {
    const student = await prisma.users.findUnique({
      where: { email: TEST_STUDENT_EMAIL },
    });
    assert.ok(student);

    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor);

    const listing = await prisma.tutor_listings.findFirst({
      where: { tutor_id: tutor.id },
    });
    assert.ok(listing);

    // Create a second session specifically to test the cancel flow
    const secondSession = await prisma.tutoring_sessions.create({
      data: {
        student_id: student.id,
        tutor_id: tutor.id,
        listing_id: listing.id,
        session_date: getNextDayOfWeek("Friday"),
        session_time: new Date("1970-01-01T10:00:00Z"),
        status: "pending",
      },
    });

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    // Student cancels the second session
    const res = await fetch(`${BASE_URL}/api/sessions/${secondSession.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({ status: "cancelled" }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.session.status, "cancelled");

    // Verify database state
    const cancelledDb = await prisma.tutoring_sessions.findUnique({
      where: { id: secondSession.id },
    });
    assert.strictEqual(cancelledDb?.status, "cancelled");
  });
});
