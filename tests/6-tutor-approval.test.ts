import "dotenv/config";
import { describe, test, before, after } from "node:test";
import assert from "node:assert";
import prisma from "@/lib/prisma";
import {
  BASE_URL,
  TEST_PASSWORD,
  getAuthCookieHeader,
} from "./test-helper";

describe("6. Tutor Application Approval Flow", () => {
  const tutorEmail = "approval-tutor@example.com";
  const tutorName = "Approval Test Tutor";
  let tutorId: number;

  before(async () => {
    // Delete target user if exists to ensure clean state
    await prisma.tutoring_sessions.deleteMany({
      where: { tutor: { email: tutorEmail } },
    });
    await prisma.tutor_listings.deleteMany({
      where: { tutor: { email: tutorEmail } },
    });
    await prisma.tutor_profiles.deleteMany({
      where: { user: { email: tutorEmail } },
    });
    await prisma.users.deleteMany({
      where: { email: tutorEmail },
    });
  });

  after(async () => {
    await prisma.$disconnect();
  });

  test("should register a tutor successfully and set initial status to pending", async () => {
    const res = await fetch(`${BASE_URL}/api/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: tutorName,
        email: tutorEmail,
        password: TEST_PASSWORD,
        role: "tutor",
      }),
    });

    const data = await res.json();
    assert.strictEqual(res.status, 201);
    tutorId = data.user.id;

    // Verify in database that status is pending
    const profile = await prisma.tutor_profiles.findUnique({
      where: { user_id: tutorId },
    });
    assert.ok(profile);
    assert.strictEqual(profile.status, "pending");
  });

  test("should fail to create listing as a pending tutor", async () => {
    const cookie = getAuthCookieHeader({
      id: tutorId,
      email: tutorEmail,
      full_name: tutorName,
      role: "tutor",
    });

    const res = await fetch(`${BASE_URL}/api/listings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        subject_name: "Tutor Assessment Test Course",
        course_code: "TAT101",
        description: "Checking approval block",
        rate_per_hour: 150,
        available_days: "Monday",
        start_time: "09:00",
        end_time: "11:00",
      }),
    });

    assert.strictEqual(res.status, 403);
    const data = await res.json();
    assert.ok(data.message.includes("must be approved"));
  });

  test("should block non-admins from approving a tutor profile", async () => {
    const studentCookie = getAuthCookieHeader({
      id: 9999,
      email: "unauthorized-student@example.com",
      full_name: "Unauthorized Student",
      role: "student",
    });

    const res = await fetch(`${BASE_URL}/api/admin/tutors/${tutorId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: studentCookie,
      },
      body: JSON.stringify({ status: "approved" }),
    });

    assert.strictEqual(res.status, 401); // Unauthorized (non-admin role)
  });

  test("should allow administrator to approve tutor profile", async () => {
    // Generate admin session cookie directly
    const adminCookie = getAuthCookieHeader({
      id: 1,
      email: "admin@bu.edu.ph",
      full_name: "Admin User",
      role: "admin",
    });

    const res = await fetch(`${BASE_URL}/api/admin/tutors/${tutorId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({ status: "approved" }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.ok(data.message.includes("status updated to approved"));

    // Check database to ensure status updated
    const profile = await prisma.tutor_profiles.findUnique({
      where: { user_id: tutorId },
    });
    assert.strictEqual(profile?.status, "approved");
  });

  test("should allow approved tutor to create a listing successfully", async () => {
    const cookie = getAuthCookieHeader({
      id: tutorId,
      email: tutorEmail,
      full_name: tutorName,
      role: "tutor",
    });

    const res = await fetch(`${BASE_URL}/api/listings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        subject_name: "Approved Course",
        course_code: "AC101",
        description: "Checking successful listing creation",
        rate_per_hour: 150,
        available_days: "Monday",
        start_time: "09:00",
        end_time: "11:00",
      }),
    });

    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.listing.subject_name, "Approved Course");
  });

  test("should allow administrator to reject tutor and suspend listings", async () => {
    const adminCookie = getAuthCookieHeader({
      id: 1,
      email: "admin@bu.edu.ph",
      full_name: "Admin User",
      role: "admin",
    });

    const res = await fetch(`${BASE_URL}/api/admin/tutors/${tutorId}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
      },
      body: JSON.stringify({ status: "rejected" }),
    });

    assert.strictEqual(res.status, 200);

    // Verify in database that tutor status is rejected
    const profile = await prisma.tutor_profiles.findUnique({
      where: { user_id: tutorId },
    });
    assert.strictEqual(profile?.status, "rejected");

    // Verify listings of the tutor are suspended
    const listings = await prisma.tutor_listings.findMany({
      where: { tutor_id: tutorId },
    });
    assert.ok(listings.length > 0);
    listings.forEach((l) => {
      assert.strictEqual(l.status, "suspended");
    });
  });
});
