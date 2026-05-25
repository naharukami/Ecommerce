import "dotenv/config";
import { describe, test, before, after } from "node:test";
import assert from "node:assert";
import prisma from "@/lib/prisma";
import {
  BASE_URL,
  TEST_PASSWORD,
  getAuthCookieHeader,
} from "./test-helper";

function getNextDayOfWeek(dayName: string): Date {
  const resultDate = new Date();
  resultDate.setDate(resultDate.getDate() + 1);
  const days = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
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

describe("8. In-App Notifications Flow", () => {
  const studentEmail = "notif-student@example.com";
  const tutorEmail = "notif-tutor@example.com";

  let studentId: number;
  let tutorId: number;
  let listingId: number;
  let listingStartTime = "09:00";
  let sessionId = 0;

  before(async () => {
    const testEmails = [studentEmail, tutorEmail];

    await prisma.notifications.deleteMany({
      where: { user: { email: { in: testEmails } } },
    });
    await prisma.tutoring_sessions.deleteMany({
      where: {
        OR: [
          { student: { email: { in: testEmails } } },
          { tutor: { email: { in: testEmails } } },
        ],
      },
    });
    await prisma.tutor_listings.deleteMany({
      where: { tutor: { email: { in: testEmails } } },
    });
    await prisma.tutor_profiles.deleteMany({
      where: { user: { email: { in: testEmails } } },
    });
    await prisma.users.deleteMany({
      where: { email: { in: testEmails } },
    });

    const student = await prisma.users.create({
      data: {
        full_name: "Notif Test Student",
        email: studentEmail,
        password: TEST_PASSWORD,
        role: "student",
      },
    });
    studentId = student.id;

    const tutor = await prisma.users.create({
      data: {
        full_name: "Notif Test Tutor",
        email: tutorEmail,
        password: TEST_PASSWORD,
        role: "tutor",
        tutor_profiles: {
          create: {
            bio: "Tutor for notifications",
            course: "CS",
            year_level: "3rd Year",
            availability: "Weekdays",
            status: "approved",
          },
        },
      },
    });
    tutorId = tutor.id;

    const listing = await prisma.tutor_listings.create({
      data: {
        tutor_id: tutorId,
        subject_name: "Data Structures",
        course_code: "CS201",
        description: "Notifications test listing",
        rate_per_hour: 150,
        available_days: "Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday",
        start_time: new Date("1970-01-01T09:00:00Z"),
        end_time: new Date("1970-01-01T17:00:00Z"),
        status: "active",
      },
    });
    listingId = listing.id;
    listingStartTime = listing.start_time.toTimeString().substring(0, 5);
  });

  after(async () => {
    await prisma.$disconnect();
  });

  test("should return 401 when fetching notifications without auth", async () => {
    const res = await fetch(`${BASE_URL}/api/notifications`);
    assert.strictEqual(res.status, 401);
  });

  test("should notify tutor when student books a session", async () => {
    const studentCookie = getAuthCookieHeader({
      id: studentId,
      email: studentEmail,
      full_name: "Notif Test Student",
      role: "student",
    });

    const bookingDate = getNextDayOfWeek("Monday");

    const res = await fetch(`${BASE_URL}/api/sessions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: studentCookie,
      },
      body: JSON.stringify({
        listing_id: listingId,
        session_date: formatDate(bookingDate),
        session_time: listingStartTime,
      }),
    });

    if (res.status !== 201) {
      const err = await res.json();
      assert.fail(`Expected 201, got ${res.status}: ${err.message}`);
    }
    const booking = await res.json();
    sessionId = booking.session.id;

    const tutorNotif = await prisma.notifications.findFirst({
      where: {
        user_id: tutorId,
        title: "New session request",
      },
      orderBy: { created_at: "desc" },
    });
    assert.ok(tutorNotif);
    assert.ok(tutorNotif.message.includes("Notif Test Student"));
    assert.ok(tutorNotif.message.includes("Data Structures"));
    assert.strictEqual(tutorNotif.link, `/tutor/sessions/${sessionId}`);
    assert.strictEqual(tutorNotif.session_id, sessionId);
  });

  test("should notify student when tutor approves session", async () => {
    const tutorCookie = getAuthCookieHeader({
      id: tutorId,
      email: tutorEmail,
      full_name: "Notif Test Tutor",
      role: "tutor",
    });

    const res = await fetch(`${BASE_URL}/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: tutorCookie,
      },
      body: JSON.stringify({ status: "approved" }),
    });

    assert.strictEqual(res.status, 200);

    const studentNotif = await prisma.notifications.findFirst({
      where: {
        user_id: studentId,
        title: "Session approved",
      },
      orderBy: { created_at: "desc" },
    });
    assert.ok(studentNotif);
    assert.ok(studentNotif.message.includes("Data Structures"));
    assert.strictEqual(studentNotif.link, `/sessions/${sessionId}`);
    assert.strictEqual(studentNotif.session_id, sessionId);
  });

  test("should list notifications and unread count for authenticated user", async () => {
    await prisma.notifications.create({
      data: {
        user_id: studentId,
        title: "Test notification",
        message: "Listing API test message",
        link: `/sessions/${sessionId || 1}`,
        is_read: false,
      },
    });

    const studentCookie = getAuthCookieHeader({
      id: studentId,
      email: studentEmail,
      full_name: "Notif Test Student",
      role: "student",
    });

    const res = await fetch(`${BASE_URL}/api/notifications`, {
      headers: { Cookie: studentCookie },
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.notifications));
    assert.ok(data.notifications.length >= 1);
    assert.ok(data.unreadCount >= 1);
    const withLink = data.notifications.find(
      (n: { link: string | null }) => n.link != null && n.link.startsWith("/sessions/"),
    );
    assert.ok(withLink, "API should return notification links");
  });

  test("should mark a single notification as read", async () => {
    const notif = await prisma.notifications.findFirst({
      where: { user_id: studentId, is_read: false },
    });
    assert.ok(notif);

    const studentCookie = getAuthCookieHeader({
      id: studentId,
      email: studentEmail,
      full_name: "Notif Test Student",
      role: "student",
    });

    const res = await fetch(`${BASE_URL}/api/notifications/${notif.id}`, {
      method: "PATCH",
      headers: { Cookie: studentCookie },
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.notification.is_read, true);

    const updated = await prisma.notifications.findUnique({
      where: { id: notif.id },
    });
    assert.strictEqual(updated?.is_read, true);
  });

  test("should mark all notifications as read", async () => {
    await prisma.notifications.create({
      data: {
        user_id: studentId,
        title: "Test unread",
        message: "Another notification",
        is_read: false,
      },
    });

    const studentCookie = getAuthCookieHeader({
      id: studentId,
      email: studentEmail,
      full_name: "Notif Test Student",
      role: "student",
    });

    const res = await fetch(`${BASE_URL}/api/notifications`, {
      method: "PATCH",
      headers: { Cookie: studentCookie },
    });

    assert.strictEqual(res.status, 200);

    const unread = await prisma.notifications.count({
      where: { user_id: studentId, is_read: false },
    });
    assert.strictEqual(unread, 0);
  });
});
