import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { getBatchTutorsStats } from "../lib/tutor-badges";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("=== DIAGNOSTIC REPORT: TUTORS & RATINGS ===\n");

  const users = await prisma.users.findMany({
    include: {
      tutor_profiles: true,
      tutor_listings: true,
    }
  });

  console.log(`Total users found: ${users.length}`);

  const tutorsInfo = [];

  for (const u of users) {
    const isApprovedTutor = u.tutor_profiles?.status === "approved";
    const hasRoleTutor = u.role === "tutor";

    if (isApprovedTutor || hasRoleTutor) {
      // Fetch reviews
      const sessions = await prisma.tutoring_sessions.findMany({
        where: { tutor_id: u.id },
        include: { review: true }
      });

      const reviewedSessions = sessions.filter(s => s.review !== null);
      const totalReviews = reviewedSessions.length;
      
      let averageRating = 0;
      if (totalReviews > 0) {
        const sum = reviewedSessions.reduce((acc, s) => acc + (s.review?.rating ?? 0), 0);
        averageRating = sum / totalReviews;
      }

      tutorsInfo.push({
        id: u.id,
        name: u.full_name,
        email: u.email,
        role: u.role,
        profileStatus: u.tutor_profiles?.status ?? "none",
        totalSessions: sessions.length,
        totalReviews,
        averageRating,
        isTopTutor: averageRating >= 4.5 && totalReviews >= 1,
      });
    }
  }

  console.table(tutorsInfo);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
