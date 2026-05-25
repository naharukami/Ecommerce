import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeListing } from "@/lib/serialize";
import { TutorListingBookings } from "@/components/tutor/TutorListingBookings";


type PageProps = { params: Promise<{ id: string }> };

export default async function TutorSessionDetailPage({ params }: PageProps) {
  const auth = await getSession();
  if (!auth || auth.role !== "tutor") redirect("/login");

  const { id } = await params;
  const sessionId = Number(id);
  if (Number.isNaN(sessionId)) notFound();

  const booking = await prisma.tutoring_sessions.findUnique({
    where: { id: sessionId },
    include: {
      listing: true,
      student: { select: { id: true, full_name: true } },
    },
  });

  if (!booking || booking.tutor_id !== auth.id) notFound();

  const listingBookings = await prisma.tutoring_sessions.findMany({
    where: {
      listing_id: booking.listing_id,
      tutor_id: auth.id,
    },
    include: {
      student: { select: { id: true, full_name: true } },
      review: true,
    },
    orderBy: [{ status: "asc" }, { created_at: "desc" }],
  });

  const listing = serializeListing(booking.listing);

  return (
    <div className="max-w-3xl space-y-8">
      <Link
        href="/tutor/sessions"
        className="text-sm text-brand hover:underline"
      >
        ← Back to session requests
      </Link>

      <div>
        <h1 className="display-title text-3xl">{listing.subject_name}</h1>
        {listing.course_code && (
          <p className="mt-1 text-brand">{listing.course_code}</p>
        )}
        {listing.rate_per_hour != null && (
          <p className="mt-2 text-lg text-ink-muted">
            {Number(listing.rate_per_hour) === 0 ? "Free" : `₱${listing.rate_per_hour} per hour`}
          </p>
        )}
        <p className="mt-2 text-sm text-ink-muted">
          {listingBookings.length}{" "}
          {listingBookings.length === 1 ? "student" : "students"} booked on this
          listing
        </p>
      </div>

      {listing.description && (
        <section>
          <h2 className="mb-2 font-semibold">Listing description</h2>
          <p className="text-ink-muted">{listing.description}</p>
        </section>
      )}


      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="display-title text-xl">Booked students</h2>
          <Link
            href={`/tutor/listings/${booking.listing_id}/bookings`}
            className="text-sm text-brand hover:underline"
          >
            Listing bookings view →
          </Link>
        </div>
        <p className="text-sm text-ink-muted">
          Update each student&apos;s request status or open their profile for
          more details.
        </p>
        <TutorListingBookings
          bookings={listingBookings}
          highlightSessionId={booking.id}
        />
      </section>
    </div>
  );
}
