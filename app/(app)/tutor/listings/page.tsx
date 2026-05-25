import Link from "next/link";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { serializeListing } from "@/lib/serialize";
import { format } from "date-fns";

export default async function TutorListingsPage() {
  const session = await getSession();
  if (!session || session.role !== "tutor") redirect("/login");

  const listings = await prisma.tutor_listings.findMany({
    where: { tutor_id: session.id },
    include: {
      _count: {
        select: { tutoring_sessions: true },
      },
    },
    orderBy: { created_at: "desc" },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display-title text-3xl">My Listings</h1>
          <p className="mt-2 text-ink-muted">
            Manage the subjects and courses you tutor.
          </p>
        </div>
        <Link
          href="/tutor/listings/new"
          className="btn-primary"
        >
          New listing
        </Link>
      </div>

      {listings.length === 0 ? (
        <div className="panel-surface p-12 text-center">
          <p className="text-ink-muted">You haven&apos;t created any listings yet.</p>
          <Link href="/tutor/listings/new" className="link-brand mt-4 inline-block">
            Create your first listing →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {listings.map((listing) => {
            const data = serializeListing(listing);
            const bookingCount = listing._count.tutoring_sessions;

            return (
              <div
                key={listing.id}
                className={`card-surface flex flex-col p-5 transition-colors ${
                  listing.status === 'suspended' ? 'border-amber-300 bg-amber-50/30' : ''
                }`}
              >
                <div className="mb-4 flex-1 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-xl font-bold text-ink">{data.subject_name}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      listing.status === 'active' ? 'bg-green-100 text-green-700' : 
                      listing.status === 'suspended' ? 'bg-amber-100 text-amber-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {listing.status}
                    </span>
                  </div>
                  {data.course_code && (
                    <p className="text-sm font-semibold text-brand uppercase tracking-wide">
                      {data.course_code}
                    </p>
                  )}
                  <p className="line-clamp-2 text-sm text-ink-muted">
                    {data.description || "No description provided."}
                  </p>
                  {data.available_days && (
                    <div className="flex flex-wrap gap-1 text-ink-muted">
                      <span className="text-sm">Available:</span>
                      {data.available_days.split(',').map((day, index) => (
                        <span key={index} className="rounded-full bg-brand-light px-2 py-0.5 text-xs font-medium text-brand-800">
                          {day.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                  {(data.start_time instanceof Date && data.end_time instanceof Date) && (
                    <p className="text-sm text-ink">
                      Time: <span className="font-medium">{format(data.start_time, "hh:mm a")} - {format(data.end_time, "hh:mm a")}</span>
                    </p>
                  )}
                  <div className="flex items-center gap-4 pt-1">
                    {data.rate_per_hour != null && (
                      <p className="text-sm font-medium text-ink">
                        {Number(data.rate_per_hour) === 0 ? "Free" : `₱${data.rate_per_hour}/hr`}
                      </p>
                    )}
                    <p className="text-xs text-ink-muted">
                      {bookingCount} {bookingCount === 1 ? 'request' : 'requests'}
                    </p>
                  </div>
                </div>

                {listing.status === 'suspended' && (
                  <div className="mb-4 rounded-lg bg-amber-100 p-2 text-[11px] font-medium text-amber-800">
                    ⚠️ This listing is suspended by an administrator and is hidden from students.
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between border-t border-line pt-4">
                  <Link
                    href={`/tutor/listings/${listing.id}/bookings`}
                    className="text-sm font-bold text-brand hover:underline"
                  >
                    View Requests
                  </Link>
                  <Link
                    href={`/tutor/listings/${listing.id}/edit`}
                    className="text-sm font-medium text-ink-muted hover:text-brand transition-colors"
                  >
                    Edit Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
