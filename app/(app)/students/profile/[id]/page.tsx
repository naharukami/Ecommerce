import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StudentProfileView } from "@/components/profile/StudentProfileView";

type PageProps = { params: Promise<{ id: string }> };

export default async function StudentPublicProfilePage({ params }: PageProps) {
  const auth = await getSession();
  if (!auth || (auth.role !== "tutor" && auth.role !== "admin")) {
    redirect("/login");
  }

  const { id } = await params;
  const studentId = Number(id);
  if (Number.isNaN(studentId)) notFound();

  const student = await prisma.users.findFirst({
    where: {
      id: studentId,
      role: "student",
      ...(auth.role === "tutor"
        ? {
            tutoring_sessions_student: {
              some: { tutor_id: auth.id },
            },
          }
        : {}),
    },
    select: {
      id: true,
      full_name: true,
      student_profiles: true,
    },
  });

  if (!student) notFound();

  return (
    <StudentProfileView
      student={student}
      backHref={auth.role === "admin" ? "/admin" : "/tutor/dashboard"}
      backLabel={
        auth.role === "admin" ? "← Back to admin" : "← Back to dashboard"
      }
    />
  );
}
