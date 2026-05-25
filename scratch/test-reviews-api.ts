import { getAuthCookieHeader } from "../tests/test-helper";

async function main() {
  const cookie = getAuthCookieHeader({
    id: 9999, // dummy student
    email: "review-student@example.com",
    full_name: "Review Test Student",
    role: "student",
  });

  const res = await fetch("http://localhost:3000/api/reviews", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie,
    },
    body: JSON.stringify({
      session_id: 1,
      rating: 5,
      comment: "Excellent",
    }),
  });

  console.log("Status:", res.status);
  console.log("Response:", await res.text());
}

main().catch(console.error);
