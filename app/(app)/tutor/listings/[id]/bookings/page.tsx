import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeListing } from "@/lib/serialize";
import { TutorListingBookings } from "@/components/tutor/TutorListingBookings";

type PageProps = { params: Promise<{ id: string }> };

export default async function ListingBookingsPage({ params }: PageProps) {
  const auth = await getSession();
  if (!auth || auth.role !== "tutor") redirect("/login");

  const { id } = await params;
  const listingId = Number(id);
  if (Number.isNaN(listingId)) notFound();

  const listingRecord = await prisma.tutor_listings.findUnique({
    where: { id: listingId },
  });

  if (!listingRecord || listingRecord.tutor_id !== auth.id) notFound();

  const bookings = await prisma.tutoring_sessions.findMany({
    where: {
      listing_id: listingId,
      tutor_id: auth.id,
    },
    include: {
      student: { select: { id: true, full_name: true } },
    },
    orderBy: [{ status: "asc" }, { created_at: "desc" }],
  });

  const listing = serializeListing(listingRecord);

  return (
    <div className="max-w-3xl space-y-8">
      <Link
        href="/tutor/dashboard"
        className="text-sm text-brand hover:underline"
      >
        ← Back to dashboard
      </Link>

      <div>
        <h1 className="display-title text-3xl">{listing.subject_name}</h1>
        {listing.course_code && (
          <p className="mt-1 text-brand">{listing.course_code}</p>
        )}
        <p className="mt-2 text-sm text-ink-muted">
          Manage all students who booked this listing.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="display-title text-xl">Booked students</h2>
        <TutorListingBookings bookings={bookings} />
      </section>

      <div className="flex flex-wrap gap-4 text-sm">
        <Link
          href={`/tutor/listings/${listingId}/edit`}
          className="text-brand hover:underline"
        >
          Edit listing
        </Link>
        {bookings[0] && (
          <Link
            href={`/tutor/sessions/${bookings[0].id}`}
            className="text-brand hover:underline"
          >
            Open latest session →
          </Link>
        )}
      </div>
    </div>
  );
}
