import prisma from "../lib/prisma";

async function main() {
  const user = await prisma.users.findUnique({
    where: { id: 32 },
    include: {
      tutor_profiles: true,
      tutor_listings: true,
    }
  });
  console.log("Tutor user:", JSON.stringify(user, null, 2));

  const listings = await prisma.tutor_listings.findMany({
    include: {
      tutor: true
    }
  });
  console.log("All listings:", JSON.stringify(listings, null, 2));
}

main().catch(console.error);
