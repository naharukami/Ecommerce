import "dotenv/config";
import { describe, test, before, after } from "node:test";
import assert from "node:assert";
import prisma from "@/lib/prisma";
import {
  BASE_URL,
  TEST_PASSWORD,
  getAuthCookieHeader,
} from "./test-helper";

describe("7. Session Ratings & Reviews Flow", () => {
  const studentEmail = "review-student@example.com";
  const tutorEmail = "review-tutor@example.com";
  
  let studentId: number;
  let tutorId: number;
  let listingId: number;
  let completedSessionId: number;
  let pendingSessionId: number;
  let otherStudentSessionId: number;

  before(async () => {
    // Delete any existing test users and related records
    const testEmails = [studentEmail, tutorEmail, "other-student@example.com"];
    await prisma.reviews.deleteMany({
      where: {
        session: {
          OR: [
            { student: { email: { in: testEmails } } },
            { tutor: { email: { in: testEmails } } },
          ],
        },
      },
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

    // Create test student
    const student = await prisma.users.create({
      data: {
        full_name: "Review Test Student",
        email: studentEmail,
        password: TEST_PASSWORD,
        role: "student",
      },
    });
    studentId = student.id;

    // Create other student (to test unauthorized review submissions)
    const otherStudent = await prisma.users.create({
      data: {
        full_name: "Other Test Student",
        email: "other-student@example.com",
        password: TEST_PASSWORD,
        role: "student",
      },
    });

    // Create test tutor and tutor profile
    const tutor = await prisma.users.create({
      data: {
        full_name: "Review Test Tutor",
        email: tutorEmail,
        password: TEST_PASSWORD,
        role: "tutor",
        tutor_profiles: {
          create: {
            bio: "Experienced reviewer",
            course: "Computer Science",
            year_level: "3rd Year",
            availability: "Flexible",
            status: "approved",
          },
        },
      },
    });
    tutorId = tutor.id;

    // Create a tutor listing
    const listing = await prisma.tutor_listings.create({
      data: {
        tutor_id: tutorId,
        subject_name: "Software Engineering",
        course_code: "SE302",
        description: "Testing reviews",
        rate_per_hour: 200,
        available_days: "Monday,Wednesday",
        start_time: new Date("1970-01-01T09:00:00Z"),
        end_time: new Date("1970-01-01T12:00:00Z"),
        status: "active",
      },
    });
    listingId = listing.id;

    // Create a completed session belonging to the test student
    const completedSession = await prisma.tutoring_sessions.create({
      data: {
        student_id: studentId,
        tutor_id: tutorId,
        listing_id: listingId,
        session_date: new Date("2026-05-27"),
        session_time: new Date("1970-01-01T09:00:00Z"),
        status: "completed",
      },
    });
    completedSessionId = completedSession.id;

    // Create a pending session belonging to the test student
    const pendingSession = await prisma.tutoring_sessions.create({
      data: {
        student_id: studentId,
        tutor_id: tutorId,
        listing_id: listingId,
        session_date: new Date("2026-05-27"),
        session_time: new Date("1970-01-01T09:00:00Z"),
        status: "pending",
      },
    });
    pendingSessionId = pendingSession.id;

    // Create a completed session belonging to the other student
    const otherStudentSession = await prisma.tutoring_sessions.create({
      data: {
        student_id: otherStudent.id,
        tutor_id: tutorId,
        listing_id: listingId,
        session_date: new Date("2026-05-27"),
        session_time: new Date("1970-01-01T09:00:00Z"),
        status: "completed",
      },
    });
    otherStudentSessionId = otherStudentSession.id;
  });

  after(async () => {
    await prisma.$disconnect();
  });

  test("should prevent student from reviewing another student's session", async () => {
    const studentCookie = getAuthCookieHeader({
      id: studentId,
      email: studentEmail,
      full_name: "Review Test Student",
      role: "student",
    });

    const res = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: studentCookie,
      },
      body: JSON.stringify({
        session_id: otherStudentSessionId,
        rating: 5,
        comment: "Excellent tutor!",
      }),
    });

    assert.strictEqual(res.status, 403);
    const data = await res.json();
    assert.ok(data.message.includes("not authorized"));
  });

  test("should prevent student from reviewing a session that is not completed", async () => {
    const studentCookie = getAuthCookieHeader({
      id: studentId,
      email: studentEmail,
      full_name: "Review Test Student",
      role: "student",
    });

    const res = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: studentCookie,
      },
      body: JSON.stringify({
        session_id: pendingSessionId,
        rating: 5,
        comment: "Not completed yet",
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.ok(data.message.includes("completed sessions"));
  });

  test("should prevent student from submitting review with invalid rating limits", async () => {
    const studentCookie = getAuthCookieHeader({
      id: studentId,
      email: studentEmail,
      full_name: "Review Test Student",
      role: "student",
    });

    const res = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: studentCookie,
      },
      body: JSON.stringify({
        session_id: completedSessionId,
        rating: 6, // Invalid > 5
        comment: "Too high",
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.ok(data.message.includes("between 1 and 5"));
  });

  test("should allow student to review completed session successfully", async () => {
    const studentCookie = getAuthCookieHeader({
      id: studentId,
      email: studentEmail,
      full_name: "Review Test Student",
      role: "student",
    });

    const res = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: studentCookie,
      },
      body: JSON.stringify({
        session_id: completedSessionId,
        rating: 5,
        comment: "Amazing tutor, highly recommended!",
      }),
    });

    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.review.rating, 5);
    assert.strictEqual(data.review.comment, "Amazing tutor, highly recommended!");

    // Check database directly
    const dbReview = await prisma.reviews.findUnique({
      where: { session_id: completedSessionId },
    });
    assert.ok(dbReview);
    assert.strictEqual(dbReview.rating, 5);
    assert.strictEqual(dbReview.comment, "Amazing tutor, highly recommended!");
  });

  test("should prevent student from reviewing the same session twice", async () => {
    const studentCookie = getAuthCookieHeader({
      id: studentId,
      email: studentEmail,
      full_name: "Review Test Student",
      role: "student",
    });

    const res = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: studentCookie,
      },
      body: JSON.stringify({
        session_id: completedSessionId,
        rating: 4,
        comment: "Second attempt",
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.ok(data.message.includes("already submitted"));
  });
});
