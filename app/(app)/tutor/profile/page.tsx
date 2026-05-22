import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ProfileEditor } from "@/components/profile/ProfileEditor";

const TUTOR_FIELDS = [
  { key: "course" as const, label: "Course / program", type: "text" as const },
  { key: "year_level" as const, label: "Year level", type: "text" as const },
  { key: "availability" as const, label: "Availability", type: "text" as const },
  { key: "bio" as const, label: "Bio", type: "textarea" as const },
];

export default async function TutorProfilePage() {
  const session = await getSession();
  if (!session || session.role !== "tutor") redirect("/login");

  const user = await prisma.users.findUnique({
    where: { id: session.id },
    select: {
      full_name: true,
      email: true,
      tutor_profiles: true,
    },
  });

  if (!user) redirect("/login");

  const profile = user.tutor_profiles;

  return (
    <ProfileEditor
      title="Tutor profile"
      subtitle="Help students learn more about you. Your listings show this information."
      roleLabel="Tutor"
      saveUrl="/api/tutor/profile"
      initial={{
        full_name: user.full_name,
        email: user.email,
        bio: profile?.bio ?? "",
        course: profile?.course ?? "",
        year_level: profile?.year_level ?? "",
        availability: profile?.availability ?? "",
      }}
      fields={TUTOR_FIELDS}
    />
  );
}
