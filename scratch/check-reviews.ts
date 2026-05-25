import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("=== DIAGNOSTIC REPORT: REVIEWS FOR TUTOR ID 61 ===\n");

  const sessions = await prisma.tutoring_sessions.findMany({
    where: { tutor_id: 61 },
    include: {
      review: true,
      student: { select: { full_name: true } }
    }
  });

  const reviewed = sessions.filter(s => s.review !== null);
  console.log(`Total sessions for tutor: ${sessions.length}`);
  console.log(`Total reviews received:  ${reviewed.length}`);

  const reviewsInfo = reviewed.map((s, index) => ({
    "Review #": index + 1,
    "Session ID": s.id,
    "Student Name": s.student.full_name,
    "Rating": s.review?.rating,
    "Comment": s.review?.comment,
    "Created At": s.review?.created_at.toLocaleDateString(),
  }));

  console.table(reviewsInfo);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
