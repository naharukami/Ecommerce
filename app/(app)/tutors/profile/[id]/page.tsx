import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { serializeListing } from "@/lib/serialize";
import { TutorProfileView } from "@/components/profile/TutorProfileView";
import { getTutorRatingStats } from "@/lib/tutor-badges";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
};

export default async function TutorPublicProfilePage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { from } = await searchParams;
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

  const tutorSessionsWithReviews = await prisma.tutoring_sessions.findMany({
    where: {
      tutor_id: tutorId,
      review: { isNot: null },
    },
    include: {
      student: { select: { full_name: true } },
      review: true,
    },
    orderBy: { created_at: "desc" },
  });

  const reviews = tutorSessionsWithReviews.map((s) => ({
    id: s.review!.id,
    rating: s.review!.rating,
    comment: s.review!.comment,
    created_at: s.review!.created_at.toISOString(),
    student_name: s.student.full_name,
  }));

  const tutorStats = await getTutorRatingStats(tutor.id);

  const isFromAdmin = from === "admin";
  const backHref = isFromAdmin ? "/admin#top-tutors-analytics" : "/tutors";
  const backLabel = isFromAdmin ? "← Back to Admin Dashboard" : "← Back to listings";

  return (
    <TutorProfileView
      tutor={{
        id: tutor.id,
        full_name: tutor.full_name,
        tutor_profiles: tutor.tutor_profiles,
      }}
      listings={listings}
      reviews={reviews}
      isTopTutor={tutorStats.isTopTutor}
      backHref={backHref}
      backLabel={backLabel}
    />
  );
}
