import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeListing } from "@/lib/serialize";
import { SessionBookingDetails } from "@/components/SessionBookingDetails";
import { SessionCancelButton } from "@/components/SessionCancelButton";
import { SessionProof } from "@/components/SessionProof";


type PageProps = { params: Promise<{ id: string }> };

export default async function SessionDetailPage({ params }: PageProps) {
  const auth = await getSession();
  if (!auth || auth.role !== "student") {
    redirect("/login");
  }

  const { id } = await params;
  const sessionId = Number(id);
  if (Number.isNaN(sessionId)) notFound();

  const booking = await prisma.tutoring_sessions.findUnique({
    where: { id: sessionId },
    include: {
      listing: {
        select: {
          status: true,
          subject_name: true,
          course_code: true,
          rate_per_hour: true,
          description: true,
          id: true,
          tutor: {
            select: {
              id: true,
              full_name: true,
              tutor_profiles: true,
            },
          },
        },
      },
    },
  });

  if (!booking || booking.student_id !== auth.id) notFound();

  const listing = booking.listing;
  const data = serializeListing(listing);
  const profile = listing.tutor.tutor_profiles;
  const canCancel =
    booking.status === "pending" || booking.status === "approved";

  return (
    <div className="max-w-3xl space-y-8">
      <Link href="/sessions" className="text-sm text-brand hover:underline">
        ← Back to My Sessions
      </Link>

      <div>
        <h1 className="display-title text-3xl">{data.subject_name}</h1>
        {listing.status === 'suspended' && (
          <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-amber-700">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-megaphone"><path d="m3 11 18-6v11l-18 6z"/><path d="M7 5v14"/><path d="M22 11v-2"/><path d="M22 7v-2"/><path d="M22 15v-2"/></svg>
            This listing has been suspended.
          </p>
        )}
        {data.course_code && (
          <p className="mt-1 text-brand">{data.course_code}</p>
        )}
        {data.rate_per_hour != null && (
          <p className="mt-2 text-lg text-ink-muted">
            ₱{data.rate_per_hour} per hour
          </p>
        )}
      </div>

      <section className="card-surface space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">About the tutor</h2>
          <Link
            href={`/tutors/profile/${listing.tutor.id}`}
            className="text-sm text-brand hover:underline"
          >
            View full profile →
          </Link>
        </div>
        <Link
          href={`/tutors/profile/${listing.tutor.id}`}
          className="font-medium text-brand hover:underline"
        >
          {listing.tutor.full_name}
        </Link>
        {profile?.course && (
          <p className="text-sm text-ink-muted">
            Course: {profile.course}
            {profile.year_level ? ` · ${profile.year_level}` : ""}
          </p>
        )}
        {profile?.availability && (
          <p className="text-sm text-ink-muted">
            Availability: {profile.availability}
          </p>
        )}
        {profile?.bio && (
          <p className="text-sm text-ink-muted">{profile.bio}</p>
        )}
      </section>

      {data.description && (
        <section>
          <h2 className="mb-2 font-semibold">Listing description</h2>
          <p className="text-ink-muted">{data.description}</p>
        </section>
      )}

      <SessionBookingDetails
        sessionDate={booking.session_date}
        sessionTime={booking.session_time}
        status={booking.status}
      />

      <SessionProof
        sessionId={booking.id}
        readOnly={true}
        initialNotes={booking.proof_notes}
        initialImage={booking.proof_image}
      />


      {canCancel ? (
        <section className="panel-surface p-5">
          <SessionCancelButton
            sessionId={booking.id}
            redirectTo="/sessions"
            fullWidth
          />
        </section>
      ) : null}
    </div>
  );
}
