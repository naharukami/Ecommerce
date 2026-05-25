import "dotenv/config";
import { describe, test, after } from "node:test";
import assert from "node:assert";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import {
  BASE_URL,
  TEST_STUDENT_EMAIL,
  getAuthCookieHeader,
  TEST_PASSWORD,
} from "./test-helper";

describe("6. Change Password Flow", () => {
  after(async () => {
    await prisma.$disconnect();
  });

  test("should prevent unauthenticated requests from changing password", async () => {
    const res = await fetch(`${BASE_URL}/api/profile/password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        currentPassword: TEST_PASSWORD,
        newPassword: "NewSecretPassword123!",
      }),
    });

    assert.strictEqual(res.status, 401);
  });

  test("should prevent changing password if current password is incorrect", async () => {
    const student = await prisma.users.findUnique({
      where: { email: TEST_STUDENT_EMAIL },
    });
    assert.ok(student);

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    const res = await fetch(`${BASE_URL}/api/profile/password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        currentPassword: "wrongpassword",
        newPassword: "NewSecretPassword123!",
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.message, "Current password is incorrect.");
  });

  test("should prevent changing password if new password is too short", async () => {
    const student = await prisma.users.findUnique({
      where: { email: TEST_STUDENT_EMAIL },
    });
    assert.ok(student);

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    const res = await fetch(`${BASE_URL}/api/profile/password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        currentPassword: TEST_PASSWORD,
        newPassword: "12345",
      }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.message, "New password must be at least 6 characters long.");
  });

  test("should successfully change password and then revert it", async () => {
    const student = await prisma.users.findUnique({
      where: { email: TEST_STUDENT_EMAIL },
    });
    assert.ok(student);

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    const newPw = "BrandNewPassword123!";

    // Change password to newPw
    const res = await fetch(`${BASE_URL}/api/profile/password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        currentPassword: TEST_PASSWORD,
        newPassword: newPw,
      }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.message, "Password updated successfully.");

    // Verify it updated in DB
    const updated = await prisma.users.findUnique({
      where: { id: student.id },
    });
    assert.ok(updated);
    const matchesNew = await bcrypt.compare(newPw, updated.password);
    assert.ok(matchesNew, "DB should contain hashed version of new password");

    // Revert the password back to original TEST_PASSWORD
    const revertRes = await fetch(`${BASE_URL}/api/profile/password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        currentPassword: newPw,
        newPassword: TEST_PASSWORD,
      }),
    });

    assert.strictEqual(revertRes.status, 200);
    const revertData = await revertRes.json();
    assert.strictEqual(revertData.message, "Password updated successfully.");

    // Final verify original password is restored
    const finalUser = await prisma.users.findUnique({
      where: { id: student.id },
    });
    assert.ok(finalUser);
    const matchesOrig = await bcrypt.compare(TEST_PASSWORD, finalUser.password);
    assert.ok(matchesOrig, "Original password should be restored in the database");
  });
});
