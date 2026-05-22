import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeListing } from "@/lib/serialize";
import { ACTIVE_SESSION_STATUSES } from "@/lib/session-booking";
import { SessionRequestForm } from "@/components/SessionRequestForm";

type PageProps = { params: Promise<{ id: string }> };

export default async function TutorListingPage({ params }: PageProps) {
  const { id } = await params;
  const listingId = Number(id);

  if (Number.isNaN(listingId)) notFound();

  const listing = await prisma.tutor_listings.findUnique({
    where: { id: listingId },
    include: {
      tutor: {
        select: {
          id: true,
          full_name: true,
          email: true,
          tutor_profiles: true,
        },
      },
    },
  });

  if (!listing) notFound();

  const data = serializeListing(listing);
  const profile = listing.tutor.tutor_profiles;
  const session = await getSession();

  const existingBooking =
    session?.role === "student"
      ? await prisma.tutoring_sessions.findFirst({
          where: {
            student_id: session.id,
            listing_id: listing.id,
            status: { in: ACTIVE_SESSION_STATUSES },
          },
          select: { id: true, status: true },
        })
      : null;

  return (
    <div className="max-w-3xl space-y-8">
      <Link href="/tutors" className="text-sm text-brand hover:underline">
        ← Back to listings
      </Link>

      <div>
        <h1 className="display-title text-3xl">{data.subject_name}</h1>
        {data.course_code && (
          <p className="mt-1 text-brand">{data.course_code}</p>
        )}
        {data.rate_per_hour != null && (
          <p className="mt-2 text-lg text-ink-muted">
            ₱{data.rate_per_hour} per hour
          </p>
        )}
      </div>

      <section className="card-surface p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-lg">About the tutor</h2>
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
          <h2 className="font-semibold mb-2">Listing description</h2>
          <p className="text-ink-muted">{data.description}</p>
        </section>
      )}

      {session?.role === "student" ? (
        existingBooking ? (
          <div className="panel-surface space-y-3 p-5">
            <h3 className="font-semibold">Request a tutoring session</h3>
            <p className="text-sm text-ink-muted">
              You already have a {existingBooking.status} booking for this
              listing. You cannot book it again until that session is completed
              or cancelled.
            </p>
            <Link
              href={`/sessions/${existingBooking.id}`}
              className="inline-block text-sm text-brand hover:underline"
            >
              View your booking →
            </Link>
          </div>
        ) : (
          <SessionRequestForm listingId={listing.id} />
        )
      ) : session ? (
        <p className="text-sm text-ink-muted">
          Only students can request tutoring sessions.
        </p>
      ) : (
        <p className="text-sm text-ink-muted">
          <Link href="/login" className="text-brand hover:underline">
            Sign in
          </Link>{" "}
          as a student to request a session.
        </p>
      )}
    </div>
  );
}
