import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import bcrypt from "bcryptjs";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = "password123";

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // Clear in FK-safe order
  await prisma.tutoring_sessions.deleteMany();
  await prisma.tutor_listings.deleteMany();
  await prisma.tutor_profiles.deleteMany();
  await prisma.student_profiles.deleteMany();
  await prisma.users.deleteMany();

  const admin = await prisma.users.create({
    data: {
      full_name: "Maria Santos",
      email: "admin@bu.edu.ph",
      password: passwordHash,
      role: "admin",
    },
  });

  const studentData = [
    {
      full_name: "Juan Dela Cruz",
      email: "juan.delacruz@bu.edu.ph",
      profile: {
        bio: "First-year engineering student looking for help in math and physics.",
        course: "BS Civil Engineering",
        year_level: "1st Year",
      },
    },
    {
      full_name: "Ana Reyes",
      email: "ana.reyes@bu.edu.ph",
      profile: {
        bio: "Preparing for midterms in programming and technical writing.",
        course: "BS Information Technology",
        year_level: "2nd Year",
      },
    },
    {
      full_name: "Mark Villanueva",
      email: "mark.villanueva@bu.edu.ph",
      profile: {
        bio: "Need support with accounting and business math subjects.",
        course: "BS Accountancy",
        year_level: "2nd Year",
      },
    },
    {
      full_name: "Sofia Mendoza",
      email: "sofia.mendoza@bu.edu.ph",
      profile: {
        bio: "Interested in peer tutoring for communication and essay writing.",
        course: "BA Communication",
        year_level: "3rd Year",
      },
    },
  ];

  const students = [];
  for (const s of studentData) {
    students.push(
      await prisma.users.create({
        data: {
          full_name: s.full_name,
          email: s.email,
          password: passwordHash,
          role: "student",
          student_profiles: { create: s.profile },
        },
      }),
    );
  }

  const tutorData = [
    {
      full_name: "Carlos Bautista",
      email: "carlos.bautista@bu.edu.ph",
      profile: {
        bio: "BS Mathematics student. I enjoy breaking down calculus and algebra into simple steps.",
        course: "BS Mathematics",
        year_level: "3rd Year",
        availability: "Mon–Fri, 4 PM – 8 PM",
      },
      listings: [
        {
          subject_name: "Calculus 1",
          course_code: "MATH 121",
          description:
            "Limits, derivatives, and applications. Ideal for first-year engineering and science students.",
          rate_per_hour: 150,
          status: "active" as const,
        },
        {
          subject_name: "College Algebra",
          course_code: "MATH 101",
          description:
            "Functions, equations, and graphing. Good for refreshing fundamentals before calculus.",
          rate_per_hour: 120,
          status: "active" as const,
        },
      ],
    },
    {
      full_name: "Patricia Gomez",
      email: "patricia.gomez@bu.edu.ph",
      profile: {
        bio: "Computer Science major with experience in programming labs and project mentoring.",
        course: "BS Computer Science",
        year_level: "4th Year",
        availability: "Weekends, 9 AM – 5 PM",
      },
      listings: [
        {
          subject_name: "Programming Fundamentals",
          course_code: "CS 101",
          description:
            "C/Java basics, loops, arrays, and simple OOP. Bring your lab exercises or past exams.",
          rate_per_hour: 200,
          status: "active" as const,
        },
        {
          subject_name: "Data Structures",
          course_code: "CS 201",
          description:
            "Linked lists, stacks, queues, trees, and basic algorithms with practice problems.",
          rate_per_hour: 250,
          status: "active" as const,
        },
      ],
    },
    {
      full_name: "Rafael Navarro",
      email: "rafael.navarro@bu.edu.ph",
      profile: {
        bio: "Accountancy student who tutors financial accounting and business math.",
        course: "BS Accountancy",
        year_level: "3rd Year",
        availability: "Tue & Thu, 1 PM – 6 PM",
      },
      listings: [
        {
          subject_name: "Financial Accounting",
          course_code: "ACCT 211",
          description:
            "Journal entries, ledgers, trial balance, and financial statements.",
          rate_per_hour: 180,
          status: "active" as const,
        },
        {
          subject_name: "Business Mathematics",
          course_code: "BUSM 101",
          description: "Interest, annuities, and basic business math applications.",
          rate_per_hour: 150,
          status: "inactive" as const,
        },
      ],
    },
    {
      full_name: "Elena Torres",
      email: "elena.torres@bu.edu.ph",
      profile: {
        bio: "Education major specializing in English communication and academic writing.",
        course: "Bachelor of Secondary Education — English",
        year_level: "4th Year",
        availability: "Mon, Wed, Fri, 2 PM – 7 PM",
      },
      listings: [
        {
          subject_name: "English Communication",
          course_code: "ENG 101",
          description:
            "Grammar, paragraph development, and oral communication practice.",
          rate_per_hour: 130,
          status: "active" as const,
        },
        {
          subject_name: "Technical Writing",
          course_code: "ENG 205",
          description:
            "Reports, memos, and research paper structure. Help with drafts and revisions.",
          rate_per_hour: 160,
          status: "active" as const,
        },
      ],
    },
  ];

  const tutors: { user: { id: number }; listings: { id: number }[] }[] = [];

  for (const t of tutorData) {
    const user = await prisma.users.create({
      data: {
        full_name: t.full_name,
        email: t.email,
        password: passwordHash,
        role: "tutor",
        tutor_profiles: { create: t.profile },
      },
    });

    const listings = [];
    for (const listing of t.listings) {
      const created = await prisma.tutor_listings.create({
        data: {
          tutor_id: user.id,
          subject_name: listing.subject_name,
          course_code: listing.course_code,
          description: listing.description,
          rate_per_hour: listing.rate_per_hour,
          status: listing.status,
        },
      });
      listings.push(created);
    }

    tutors.push({ user, listings });
  }

  const sessions = [
    {
      student: students[0],
      tutor: tutors[0].user,
      listing: tutors[0].listings[0],
      session_date: new Date("2026-05-20"),
      session_time: new Date("1970-01-01T14:00:00"),
      status: "approved" as const,
    },
    {
      student: students[0],
      tutor: tutors[1].user,
      listing: tutors[1].listings[0],
      session_date: new Date("2026-05-22"),
      session_time: new Date("1970-01-01T10:00:00"),
      status: "pending" as const,
    },
    {
      student: students[1],
      tutor: tutors[0].user,
      listing: tutors[0].listings[1],
      session_date: new Date("2026-05-18"),
      session_time: new Date("1970-01-01T16:30:00"),
      status: "completed" as const,
    },
    {
      student: students[1],
      tutor: tutors[2].user,
      listing: tutors[2].listings[0],
      session_date: new Date("2026-05-25"),
      session_time: new Date("1970-01-01T13:00:00"),
      status: "pending" as const,
    },
    {
      student: students[2],
      tutor: tutors[3].user,
      listing: tutors[3].listings[0],
      session_date: new Date("2026-05-21"),
      session_time: new Date("1970-01-01T15:00:00"),
      status: "approved" as const,
    },
    {
      student: students[2],
      tutor: tutors[1].user,
      listing: tutors[1].listings[1],
      session_date: new Date("2026-05-15"),
      session_time: new Date("1970-01-01T11:00:00"),
      status: "cancelled" as const,
    },
    {
      student: students[3],
      tutor: tutors[3].user,
      listing: tutors[3].listings[1],
      session_date: new Date("2026-05-24"),
      session_time: new Date("1970-01-01T17:00:00"),
      status: "pending" as const,
    },
    {
      student: students[3],
      tutor: tutors[0].user,
      listing: tutors[0].listings[0],
      session_date: new Date("2026-05-10"),
      session_time: new Date("1970-01-01T09:00:00"),
      status: "completed" as const,
    },
  ];

  for (const s of sessions) {
    await prisma.tutoring_sessions.create({
      data: {
        student_id: s.student.id,
        tutor_id: s.tutor.id,
        listing_id: s.listing.id,
        session_date: s.session_date,
        session_time: s.session_time,
        status: s.status,
      },
    });
  }

  const counts = await Promise.all([
    prisma.users.count(),
    prisma.tutor_profiles.count(),
    prisma.student_profiles.count(),
    prisma.tutor_listings.count(),
    prisma.tutoring_sessions.count(),
  ]);

  console.log("Database seeded successfully.\n");
  console.log("Counts:");
  console.log(`  users:              ${counts[0]}`);
  console.log(`  tutor_profiles:     ${counts[1]}`);
  console.log(`  student_profiles:   ${counts[2]}`);
  console.log(`  tutor_listings:     ${counts[3]}`);
  console.log(`  tutoring_sessions:  ${counts[4]}`);
  console.log("\nDemo login (all accounts):");
  console.log(`  Password: ${DEMO_PASSWORD}`);
  console.log(`  Admin:   ${admin.email}`);
  console.log("  Students:");
  students.forEach((s) => console.log(`    - ${s.email}`));
  console.log("  Tutors:");
  tutorData.forEach((t) => console.log(`    - ${t.email}`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
