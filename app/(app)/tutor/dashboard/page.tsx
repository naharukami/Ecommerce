import Link from "next/link";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { serializeListing } from "@/lib/serialize";
import { format } from "date-fns";

export default async function TutorDashboardPage() {
  const session = await getSession();
  if (!session || session.role !== "tutor") redirect("/login");

  const [listings, sessions] = await Promise.all([
    prisma.tutor_listings.findMany({
      where: { tutor_id: session.id },
      orderBy: { created_at: "desc" },
    }),
    prisma.tutoring_sessions.findMany({
      where: { tutor_id: session.id },
      include: {
        student: { select: { id: true, full_name: true } },
        listing: { select: { subject_name: true } },
      },
      orderBy: { created_at: "desc" },
      take: 10,
    }),
  ]);

  const suspendedListings = listings.filter(l => l.status === 'suspended');

  return (
    <div className="space-y-10">
      {suspendedListings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-lg">⚠️</span>
            <div>
              <p className="font-bold">Listings Suspended</p>
              <p className="text-sm">One or more of your listings have been suspended by an administrator. These listings are hidden from students.</p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display-title text-3xl">Tutor Dashboard</h1>
          <p className="mt-2 text-ink-muted">
            Manage your listings and session requests.
          </p>
        </div>
        <Link
          href="/tutor/listings/new"
          className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover"
        >
          New listing
        </Link>
      </div>

      <section className="space-y-4">
        <h2 className="display-title text-xl">Your listings</h2>
        {listings.length === 0 ? (
          <p className="text-ink-muted">No listings yet.</p>
        ) : (
          <div className="space-y-3">
            {listings.map((listing) => {
              const data = serializeListing(listing);
              return (
                <div
                  key={listing.id}
                  className={`panel-surface flex flex-col justify-between gap-3 p-4 transition-colors ${
                    listing.status === 'suspended' ? 'border-amber-300 bg-amber-50/30' : ''
                  }`}
                >
                  <div>
                    <p className="font-medium">{data.subject_name}</p>
                    {data.course_code && (
                      <p className="text-sm font-semibold text-brand uppercase tracking-wide">
                        {data.course_code}
                      </p>
                    )}
                    <p className="line-clamp-2 text-sm text-ink-muted">
                      {data.description || "No description provided."}
                    </p>
                    {data.available_days && (
                      <div className="flex flex-wrap gap-1 mt-2 text-ink-muted">
                        <span className="text-sm">Available:</span>
                        {data.available_days.split(',').map((day, index) => (
                          <span key={index} className="rounded-full bg-brand-light px-2 py-0.5 text-xs font-medium text-brand-800">
                            {day.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                    {(data.start_time instanceof Date && data.end_time instanceof Date) && (
                      <p className="text-sm text-ink mt-1">
                        Time: <span className="font-medium">{format(data.start_time, "hh:mm a")} - {format(data.end_time, "hh:mm a")}</span>
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        listing.status === 'active' ? 'bg-green-100 text-green-700' : 
                        listing.status === 'suspended' ? 'bg-amber-100 text-amber-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {listing.status}
                      </span>
                      {data.rate_per_hour != null && (
                        <span className="text-sm text-ink-muted">· ₱{data.rate_per_hour}/hr</span>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap justify-end gap-3 border-t border-line pt-4">
                    <Link
                      href={`/tutor/listings/${listing.id}/edit`}
                      className="btn-ghost"
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/tutor/listings/${listing.id}/bookings`}
                      className="btn-primary"
                    >
                      Bookings
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="display-title text-xl">Recent session requests</h2>
          <Link
            href="/tutor/sessions"
            className="text-sm text-brand hover:underline"
          >
            View all sessions →
          </Link>
        </div>
        {sessions.length === 0 ? (
          <p className="text-ink-muted">No session requests yet.</p>
        ) : (
          <div className="space-y-3">
            {sessions.map((s) => (
              <Link
                key={s.id}
                href={`/tutor/sessions/${s.id}`}
                className="panel-surface flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:border-brand"
              >
                <div>
                  <p className="font-medium">{s.listing.subject_name}</p>
                  <p className="text-sm text-ink-muted">
                    Student: {s.student.full_name}
                    {s.session_date &&
                      ` · ${s.session_date.toLocaleDateString()}`}
                  </p>
                  <p className="mt-1 text-xs text-brand">
                    Open to manage all students on this listing
                  </p>
                </div>
                <span className="rounded-full bg-brand-light px-3 py-1 text-xs font-medium capitalize text-brand">
                  {s.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
