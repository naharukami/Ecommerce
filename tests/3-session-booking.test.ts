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
  // Ensure it is at least tomorrow to bypass getMinBookingDate restriction
  resultDate.setDate(resultDate.getDate() + 1);
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const targetDay = days.indexOf(dayName);
  while (resultDate.getDay() !== targetDay) {
    resultDate.setDate(resultDate.getDate() + 1);
  }
  return resultDate;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

describe("3. Session Booking Flow", () => {
  after(async () => {
    await prisma.$disconnect();
  });
  test("should fail to book if student is not authenticated", async () => {
    const res = await fetch(`${BASE_URL}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listing_id: 1,
        session_date: "2026-05-25",
        session_time: "09:00",
      }),
    });

    assert.strictEqual(res.status, 401);
  });

  test("should fail to book a session for today/too soon", async () => {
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

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    // Pick today's date
    const todayStr = formatDate(new Date());

    const validTime = listing.start_time.toTimeString().substring(0, 5);

    const res = await fetch(`${BASE_URL}/api/sessions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        listing_id: listing.id,
        session_date: todayStr,
        session_time: validTime,
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.message, "Please choose a date starting tomorrow or later.");
  });

  test("should fail to book on a day of the week tutor is unavailable", async () => {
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

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    // Tutor is available Mon, Wed, Fri. Next Tuesday should fail.
    const tuesday = getNextDayOfWeek("Tuesday");
    const tuesdayStr = formatDate(tuesday);

    const validTime = listing.start_time.toTimeString().substring(0, 5);

    const res = await fetch(`${BASE_URL}/api/sessions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        listing_id: listing.id,
        session_date: tuesdayStr,
        session_time: validTime,
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.ok(data.message.includes("The tutor is not available on Tuesdays."));
  });

  test("should book session successfully on an available day", async () => {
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

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    // Next Wednesday should succeed.
    const wednesday = getNextDayOfWeek("Wednesday");
    const wednesdayStr = formatDate(wednesday);

    const validTime = listing.start_time.toTimeString().substring(0, 5);

    const res = await fetch(`${BASE_URL}/api/sessions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        listing_id: listing.id,
        session_date: wednesdayStr,
        session_time: validTime,
      }),
    });

    const data = await res.json();
    assert.strictEqual(res.status, 201, `Failed to book session: ${JSON.stringify(data)}`);
    assert.ok(data.session);
    assert.strictEqual(data.session.status, "pending");
  });
});
