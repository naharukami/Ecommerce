import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { serializeListing } from "@/lib/serialize";
import { TutorProfileView } from "@/components/profile/TutorProfileView";

type PageProps = { params: Promise<{ id: string }> };

export default async function TutorPublicProfilePage({ params }: PageProps) {
  const { id } = await params;
  const tutorId = Number(id);

  if (Number.isNaN(tutorId)) notFound();

  const tutor = await prisma.users.findFirst({
    where: { id: tutorId, role: "tutor" },
    select: {
      id: true,
      full_name: true,
      tutor_profiles: true,
      tutor_listings: {
        where: { status: "active" },
        orderBy: { created_at: "desc" },
      },
    },
  });

  if (!tutor) notFound();

  const listings = tutor.tutor_listings.map((listing) => {
    const data = serializeListing(listing);
    return {
      id: data.id,
      subject_name: data.subject_name,
      course_code: data.course_code,
      rate_per_hour: data.rate_per_hour,
    };
  });

  return (
    <TutorProfileView
      tutor={{
        id: tutor.id,
        full_name: tutor.full_name,
        tutor_profiles: tutor.tutor_profiles,
      }}
      listings={listings}
    />
  );
}
