import "dotenv/config";
import { describe, test, before, after } from "node:test";
import assert from "node:assert";
import prisma from "@/lib/prisma";
import {
  BASE_URL,
  TEST_STUDENT_EMAIL,
  TEST_TUTOR_EMAIL,
  TEST_PASSWORD,
  cleanupDb,
} from "./test-helper";

describe("1. Authentication Flow", () => {
  before(async () => {
    // Start with a clean database state
    await cleanupDb();
  });

  after(async () => {
    await prisma.$disconnect();
  });

  test("should register a test student successfully", async () => {
    const res = await fetch(`${BASE_URL}/api/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: "Test Student",
        email: TEST_STUDENT_EMAIL,
        password: TEST_PASSWORD,
        role: "student",
      }),
    });

    const data = await res.json();
    assert.strictEqual(res.status, 201, `Failed to register student: ${JSON.stringify(data)}`);
    assert.strictEqual(data.user.email, TEST_STUDENT_EMAIL);
    assert.strictEqual(data.user.role, "student");
  });

  test("should register a test tutor successfully", async () => {
    const res = await fetch(`${BASE_URL}/api/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: "Test Tutor",
        email: TEST_TUTOR_EMAIL,
        password: TEST_PASSWORD,
        role: "tutor",
      }),
    });

    const data = await res.json();
    assert.strictEqual(res.status, 201, `Failed to register tutor: ${JSON.stringify(data)}`);
    assert.strictEqual(data.user.email, TEST_TUTOR_EMAIL);
    assert.strictEqual(data.user.role, "tutor");
  });

  test("should return 401 when logging in with incorrect credentials", async () => {
    const res = await fetch(`${BASE_URL}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: TEST_STUDENT_EMAIL,
        password: "WrongPassword123!",
      }),
    });

    assert.strictEqual(res.status, 401);
    const data = await res.json();
    assert.strictEqual(data.message, "Invalid credentials");
  });

  test("should log in successfully with correct credentials and return cookies", async () => {
    const res = await fetch(`${BASE_URL}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: TEST_STUDENT_EMAIL,
        password: TEST_PASSWORD,
      }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.message, "Login successful");
    assert.strictEqual(data.user.email, TEST_STUDENT_EMAIL);

    // Verify Set-Cookie header contains tutoroo_session
    const setCookie = res.headers.get("set-cookie");
    assert.ok(setCookie && setCookie.includes("tutoroo_session"), "tutoroo_session cookie not set");
  });

  test("should block access to /api/me without a session cookie", async () => {
    const res = await fetch(`${BASE_URL}/api/me`);
    assert.strictEqual(res.status, 401);
  });
});
