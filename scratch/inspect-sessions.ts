import prisma from "../lib/prisma";

async function main() {
  const sessions = await prisma.tutoring_sessions.findMany({
    where: { listing_id: 32 }
  });
  console.log("Sessions for listing 32:", JSON.stringify(sessions, null, 2));
}

main().catch(console.error);
