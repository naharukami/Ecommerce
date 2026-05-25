import Link from "next/link";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { serializeListing } from "@/lib/serialize";
import { format } from "date-fns";
import { sessionStatusClassName, sessionStatusLabel } from "@/lib/session-status";
import { getInitials } from "@/lib/profile";
import { formatSessionDate, formatSessionTime } from "@/lib/session-datetime";

export default async function TutorDashboardPage() {
  const session = await getSession();
  if (!session || session.role !== "tutor") redirect("/login");

  const [listings, sessions, tutorProfile, tutorReviews, allTutorSessions] = await Promise.all([
    prisma.tutor_listings.findMany({
      where: { tutor_id: session.id },
      orderBy: { created_at: "desc" },
    }),
    prisma.tutoring_sessions.findMany({
      where: { tutor_id: session.id },
      include: {
        student: { select: { id: true, full_name: true } },
        listing: { select: { id: true, subject_name: true, course_code: true } },
      },
      orderBy: { created_at: "desc" },
      take: 10,
    }),
    prisma.tutor_profiles.findUnique({
      where: { user_id: session.id },
      select: { status: true },
    }),
    prisma.reviews.findMany({
      where: {
        session: {
          tutor_id: session.id,
        },
      },
      select: {
        rating: true,
      },
    }),
    prisma.tutoring_sessions.findMany({
      where: { tutor_id: session.id },
      select: { status: true },
    }),
  ]);

  const totalCount = allTutorSessions.length;
  const pendingCount = allTutorSessions.filter(s => s.status === 'pending').length;
  const approvedCount = allTutorSessions.filter(s => s.status === 'approved').length;
  const completedCount = allTutorSessions.filter(s => s.status === 'completed').length;

  const reviewCount = tutorReviews.length;
  const averageRating = reviewCount > 0
    ? (tutorReviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount).toFixed(1)
    : null;

  const suspendedListings = listings.filter(l => l.status === 'suspended');

  return (
    <div className="space-y-10">
      {tutorProfile?.status === "pending" && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 shadow-sm animate-pulse">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-lg">⏳</span>
            <div>
              <p className="font-bold">Application Pending Approval</p>
              <p className="text-sm">Your tutor application is currently pending administrative review. You will be able to create new listings once approved.</p>
            </div>
          </div>
        </div>
      )}

      {tutorProfile?.status === "rejected" && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-lg">❌</span>
            <div>
              <p className="font-bold">Application Rejected</p>
              <p className="text-sm">Your tutor application has been rejected by an administrator. Please update your profile details for re-assessment or contact support.</p>
            </div>
          </div>
        </div>
      )}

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
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="display-title text-3xl font-extrabold text-ink">Tutor Dashboard</h1>
            {averageRating && (
              <Link
                href={`/tutors/profile/${session.id}`}
                className="inline-flex items-center gap-1 text-sm font-bold text-amber-500 bg-amber-50 rounded-full px-2.5 py-0.5 border border-amber-200 hover:bg-amber-100/50 hover:border-amber-300 transition-colors shadow-sm mt-1"
                title="View your public profile reviews"
              >
                ⭐ {averageRating}
                <span className="text-xs text-ink-muted font-normal">
                  ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
                </span>
              </Link>
            )}
          </div>
          <p className="text-sm text-ink-muted leading-relaxed">
            Manage your listings and session requests.
          </p>
        </div>
        {tutorProfile?.status === "approved" && (
          <Link
            href="/tutor/listings/new"
            className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover shadow-sm"
          >
            New listing
          </Link>
        )}
      </div>

      {/* Metrics Dashboard */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Bookings", value: totalCount, bg: "bg-card border-line/60 text-ink" },
          { label: "Pending Approval", value: pendingCount, bg: "bg-amber-50/50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-300" },
          { label: "Approved (Active)", value: approvedCount, bg: "bg-brand-soft/40 border-brand-light/60 text-brand" },
          { label: "Completed", value: completedCount, bg: "bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300" },
        ].map((stat, i) => (
          <div key={i} className={`border rounded-xl p-4 shadow-sm flex flex-col justify-between ${stat.bg}`}>
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-75">{stat.label}</span>
            <span className="text-2xl font-extrabold mt-1">{stat.value}</span>
          </div>
        ))}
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
                        <span className="text-sm text-ink-muted">· {Number(data.rate_per_hour) === 0 ? "Free" : `₱${data.rate_per_hour}/hr`}</span>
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
            {sessions.map((s) => {
              // Pick custom colors based on status
              let statusColorClass = "border-l-4 border-l-gray-300 bg-card hover:border-brand";
              if (s.status === "pending") {
                statusColorClass = "border-l-4 border-l-amber-400 bg-card hover:border-amber-500 hover:bg-amber-50/10 dark:hover:bg-amber-950/20";
              } else if (s.status === "approved") {
                statusColorClass = "border-l-4 border-l-brand bg-card hover:border-brand-hover hover:bg-brand-soft/10";
              } else if (s.status === "completed") {
                statusColorClass = "border-l-4 border-l-emerald-500 bg-card hover:border-emerald-600 hover:bg-emerald-50/10 dark:hover:bg-emerald-950/20";
              }

              return (
                <Link
                  key={s.id}
                  href={`/tutor/sessions/${s.id}`}
                  className={`group relative block rounded-2xl border border-line/60 p-5 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 duration-200 ${statusColorClass}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {/* Student Avatar Circle */}
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-xs font-extrabold text-white shadow-sm border border-brand-light">
                        {getInitials(s.student.full_name)}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-bold text-ink leading-tight group-hover:text-brand transition-colors">
                            {s.listing.subject_name}
                          </h2>
                          {s.listing.course_code && (
                            <span className="inline-block bg-line/30 text-ink-muted text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded">
                              {s.listing.course_code}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-muted font-medium">
                          Student: <span className="text-ink font-semibold">{s.student.full_name}</span>
                        </p>
                        {s.session_date && (
                          <p className="text-xs text-ink-muted flex items-center gap-1">
                            <span>{formatSessionDate(s.session_date)}</span>
                            {s.session_time && (
                              <>
                                <span className="text-line-strong">•</span>
                                <span>{formatSessionTime(s.session_time)}</span>
                              </>
                            )}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span
                      className={`self-start sm:self-center shrink-0 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider capitalize ${sessionStatusClassName(s.status)}`}
                    >
                      {sessionStatusLabel(s.status)}
                    </span>
                  </div>

                  {/* Animated hover arrow */}
                  <div className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-brand pointer-events-none">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
