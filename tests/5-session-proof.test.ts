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

describe("5. Session Proof & Proceedings Flow", () => {
  after(async () => {
    await prisma.$disconnect();
  });

  const dummyBase64Image = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";
  const dummyNotes = "Discussed automated testing and quality assurance metrics. Covered integration testing patterns using Node.js.";

  test("should prevent student from uploading/updating session proof", async () => {
    const student = await prisma.users.findUnique({
      where: { email: TEST_STUDENT_EMAIL },
    });
    assert.ok(student);

    const session = await prisma.tutoring_sessions.findFirst({
      where: { student_id: student.id, status: "approved" },
    });
    assert.ok(session, "Approved tutoring session must exist");

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    const res = await fetch(`${BASE_URL}/api/sessions/${session.id}/proof`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        proof_image: dummyBase64Image,
        proof_notes: dummyNotes,
      }),
    });

    // Students are forbidden to modify proof (requireAuth role must be tutor)
    assert.strictEqual(res.status, 403);
  });

  test("should allow tutor to upload/update session proof successfully", async () => {
    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor);

    const session = await prisma.tutoring_sessions.findFirst({
      where: { tutor_id: tutor.id, status: "approved" },
    });
    assert.ok(session);

    const cookie = getAuthCookieHeader({
      id: tutor.id,
      email: tutor.email,
      full_name: tutor.full_name,
      role: tutor.role,
    });

    const res = await fetch(`${BASE_URL}/api/sessions/${session.id}/proof`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        proof_image: dummyBase64Image,
        proof_notes: dummyNotes,
      }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.proof_notes, dummyNotes);
    assert.strictEqual(data.proof_image, dummyBase64Image);

    // Verify database field matches directly
    const updatedSession = await prisma.tutoring_sessions.findUnique({
      where: { id: session.id },
    });
    assert.strictEqual(updatedSession?.proof_notes, dummyNotes);
    assert.strictEqual(updatedSession?.proof_image, dummyBase64Image);
  });

  test("should allow student of the session to view/read the proof and proceedings", async () => {
    const student = await prisma.users.findUnique({
      where: { email: TEST_STUDENT_EMAIL },
    });
    assert.ok(student);

    const session = await prisma.tutoring_sessions.findFirst({
      where: { student_id: student.id, status: "approved" },
    });
    assert.ok(session);

    const cookie = getAuthCookieHeader({
      id: student.id,
      email: student.email,
      full_name: student.full_name,
      role: student.role,
    });

    const res = await fetch(`${BASE_URL}/api/sessions/${session.id}/proof`, {
      headers: {
        Cookie: cookie,
      },
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.proof_notes, dummyNotes);
    assert.strictEqual(data.proof_image, dummyBase64Image);
  });

  test("should prevent tutor from completing session without uploading session proof", async () => {
    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor);

    let session = await prisma.tutoring_sessions.findFirst({
      where: { tutor_id: tutor.id, status: "approved", proof_image: null },
    });

    if (!session) {
      const student = await prisma.users.findUnique({
        where: { email: TEST_STUDENT_EMAIL },
      });
      assert.ok(student);
      const listing = await prisma.tutor_listings.findFirst({
        where: { tutor_id: tutor.id },
      });
      assert.ok(listing);
      session = await prisma.tutoring_sessions.create({
        data: {
          student_id: student.id,
          tutor_id: tutor.id,
          listing_id: listing.id,
          status: "approved",
        },
      });
    }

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
      body: JSON.stringify({ status: "completed" }),
    });

    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.ok(data.message.includes("upload session proceedings"));
  });

  test("should allow tutor to complete session after uploading session proof", async () => {
    const tutor = await prisma.users.findUnique({
      where: { email: TEST_TUTOR_EMAIL },
    });
    assert.ok(tutor);

    let session = await prisma.tutoring_sessions.findFirst({
      where: { tutor_id: tutor.id, status: "approved", NOT: { proof_image: null } },
    });

    if (!session) {
      const student = await prisma.users.findUnique({
        where: { email: TEST_STUDENT_EMAIL },
      });
      assert.ok(student);
      const listing = await prisma.tutor_listings.findFirst({
        where: { tutor_id: tutor.id },
      });
      assert.ok(listing);
      session = await prisma.tutoring_sessions.create({
        data: {
          student_id: student.id,
          tutor_id: tutor.id,
          listing_id: listing.id,
          status: "approved",
          proof_image: dummyBase64Image,
          proof_notes: dummyNotes,
        },
      });
    }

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
      body: JSON.stringify({ status: "completed" }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.session.status, "completed");
  });
});
