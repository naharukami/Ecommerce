import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeListing } from "@/lib/serialize";
import { ListingForm } from "@/components/ListingForm";
import { ListingDeleteButton } from "@/components/ListingDeleteButton";

type PageProps = { params: Promise<{ id: string }> };

export default async function EditListingPage({ params }: PageProps) {
  const session = await getSession();
  if (!session || session.role !== "tutor") redirect("/login");

  const { id } = await params;
  const listingId = Number(id);
  if (Number.isNaN(listingId)) notFound();

  const [listing, bookingCount] = await Promise.all([
    prisma.tutor_listings.findUnique({
      where: { id: listingId },
    }),
    prisma.tutoring_sessions.count({
      where: { listing_id: listingId },
    }),
  ]);

  if (!listing || listing.tutor_id !== session.id) notFound();

  const data = serializeListing(listing);

  return (
    <div className="space-y-8 max-w-lg mx-auto">
      <div>
        <div className="space-y-2">
          <h1 className="display-title text-3xl font-extrabold text-ink">Edit Listing</h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Update your tutor listing details.
          </p>
        </div>
        <Link
          href={`/tutor/listings/${listingId}/bookings`}
          className="mt-3 inline-block text-sm font-semibold text-brand hover:underline"
        >
          View all booked students →
        </Link>
      </div>

      <div className="card-surface p-6 sm:p-8 shadow-md">
        <ListingForm
          initial={{
            id: listing.id,
            subject_name: data.subject_name,
            course_code: data.course_code,
            description: data.description,
            rate_per_hour: data.rate_per_hour,
            available_days: data.available_days,
            start_time: data.start_time,
            end_time: data.end_time,
            status: data.status,
          }}
        />
      </div>

      <section className="card-surface p-6 sm:p-8 border border-red-200/50 dark:border-red-950/50 bg-red-50/20 dark:bg-red-950/10 shadow-sm space-y-4">
        <div>
          <h2 className="text-sm font-bold text-red-600 uppercase tracking-wide">Danger Zone</h2>
          <p className="mt-1 text-sm text-ink-muted leading-relaxed">
            Permanently remove this listing from Tutoroo.
          </p>
        </div>
        <div>
          <ListingDeleteButton
            listingId={listing.id}
            listingName={data.subject_name}
            bookingCount={bookingCount}
          />
        </div>
      </section>
    </div>
  );
}
