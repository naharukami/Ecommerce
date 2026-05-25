import "dotenv/config";
import { describe, test, before, after } from "node:test";
import assert from "node:assert";
import prisma from "@/lib/prisma";
import {
  BASE_URL,
  TEST_TUTOR_EMAIL,
  getAuthCookieHeader,
} from "./test-helper";

describe("2. Tutor Listings Flow", () => {
  before(async () => {
    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    if (tutor) {
      await prisma.tutor_profiles.update({
        where: { user_id: tutor.id },
        data: { status: "approved" },
      });
    }
  });

  after(async () => {
    await prisma.$disconnect();
  });

  test("should fail to create listing if unauthorized", async () => {
    const res = await fetch(`${BASE_URL}/api/listings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject_name: "Software Testing",
        course_code: "IT301",
        description: "Testing listings",
        rate_per_hour: 150,
        available_days: "Monday,Friday",
        start_time: "09:00",
        end_time: "12:00",
      }),
    });

    assert.strictEqual(res.status, 401);
  });

  test("should fail to create listing with validation errors (e.g. rate per hour is negative)", async () => {
    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor, "Tutor user must exist from auth tests");

    const cookie = getAuthCookieHeader({
      id: tutor.id,
      email: tutor.email,
      full_name: tutor.full_name,
      role: tutor.role,
    });

    const res = await fetch(`${BASE_URL}/api/listings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        subject_name: "Software Testing",
        course_code: "IT301",
        description: "Negative rate test",
        rate_per_hour: -100, // Invalid: negative
        available_days: "Monday",
        start_time: "09:00",
        end_time: "10:00",
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.ok(data.errors, "Expected validation errors list");
    assert.ok(data.errors.rate_per_hour, "Expected rate_per_hour error");
  });

  test("should fail to create listing with duration > 4 hours", async () => {
    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor, "Tutor user must exist");

    const cookie = getAuthCookieHeader({
      id: tutor.id,
      email: tutor.email,
      full_name: tutor.full_name,
      role: tutor.role,
    });

    const res = await fetch(`${BASE_URL}/api/listings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        subject_name: "Software Testing",
        course_code: "IT301",
        description: "Too long test",
        rate_per_hour: 200,
        available_days: "Monday",
        start_time: "08:00",
        end_time: "13:00", // 5 hours - invalid (max 4 hours)
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.ok(data.errors, "Expected validation errors list");
  });

  test("should create listing successfully with valid data", async () => {
    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor, "Tutor user must exist");

    const cookie = getAuthCookieHeader({
      id: tutor.id,
      email: tutor.email,
      full_name: tutor.full_name,
      role: tutor.role,
    });

    const res = await fetch(`${BASE_URL}/api/listings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        subject_name: "Software Testing",
        course_code: "IT301",
        description: "Learn QA and automated testing",
        rate_per_hour: 250,
        available_days: "Monday,Wednesday,Friday",
        start_time: "09:00",
        end_time: "12:00",
      }),
    });

    const data = await res.json();
    assert.strictEqual(res.status, 201, `Failed to create listing: ${JSON.stringify(data)}`);
    assert.strictEqual(data.listing.subject_name, "Software Testing");
    assert.strictEqual(data.listing.course_code, "IT301");
  });

  test("should retrieve active listings including the newly created one", async () => {
    const res = await fetch(`${BASE_URL}/api/listings`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.listings));

    const listing = data.listings.find(
      (l: { subject_name: string; course_code: string; rate_per_hour: number | string }) =>
        l.subject_name === "Software Testing" && l.course_code === "IT301"
    );
    assert.ok(listing, "Listing not found in retrieved listings list");
    assert.strictEqual(Number(listing.rate_per_hour), 250);
  });

  test("should create free listing successfully with rate_per_hour = 0", async () => {
    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor, "Tutor user must exist");

    const cookie = getAuthCookieHeader({
      id: tutor.id,
      email: tutor.email,
      full_name: tutor.full_name,
      role: tutor.role,
    });

    const res = await fetch(`${BASE_URL}/api/listings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        subject_name: "Free QA Tutoring",
        course_code: "IT302",
        description: "Free sessions for testing",
        rate_per_hour: 0,
        available_days: "Tuesday",
        start_time: "10:00",
        end_time: "12:00",
      }),
    });

    const data = await res.json();
    assert.strictEqual(res.status, 201, `Failed to create listing: ${JSON.stringify(data)}`);
    assert.strictEqual(data.listing.subject_name, "Free QA Tutoring");
    assert.strictEqual(Number(data.listing.rate_per_hour), 0);
  });
});
