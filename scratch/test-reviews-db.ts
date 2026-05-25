import prisma from "../lib/prisma";

async function main() {
  try {
    const session = await prisma.tutoring_sessions.findFirst({
      include: { review: true },
    });
    console.log("Session query success:", session);

    const review = await prisma.reviews.findFirst();
    console.log("Review query success:", review);
  } catch (error) {
    console.error("Prisma error:", error);
  }
}

main().catch(console.error);
