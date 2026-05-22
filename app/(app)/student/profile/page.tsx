import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ProfileEditor } from "@/components/profile/ProfileEditor";

const STUDENT_FIELDS = [
  { key: "course" as const, label: "Course / program", type: "text" as const },
  { key: "year_level" as const, label: "Year level", type: "text" as const },
  { key: "bio" as const, label: "Bio", type: "textarea" as const },
];

export default async function StudentProfilePage() {
  const session = await getSession();
  if (!session || session.role !== "student") redirect("/login");

  const user = await prisma.users.findUnique({
    where: { id: session.id },
    select: {
      full_name: true,
      email: true,
      student_profiles: true,
    },
  });

  if (!user) redirect("/login");

  const profile = user.student_profiles;

  return (
    <ProfileEditor
      title="Student profile"
      subtitle="Keep your academic details up to date for a better tutoring experience."
      roleLabel="Student"
      saveUrl="/api/student/profile"
      initial={{
        full_name: user.full_name,
        email: user.email,
        bio: profile?.bio ?? "",
        course: profile?.course ?? "",
        year_level: profile?.year_level ?? "",
      }}
      fields={STUDENT_FIELDS}
    />
  );
}
