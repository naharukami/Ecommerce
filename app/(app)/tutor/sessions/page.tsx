import Link from "next/link";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  formatSessionDate,
  formatSessionTime,
} from "@/lib/session-datetime";
import { sessionStatusClassName, sessionStatusLabel } from "@/lib/session-status";
import { getInitials } from "@/lib/profile";

export default async function TutorSessionsPage() {
  const auth = await getSession();
  if (!auth || auth.role !== "tutor") redirect("/login");

  const sessions = await prisma.tutoring_sessions.findMany({
    where: { tutor_id: auth.id },
    include: {
      student: { select: { id: true, full_name: true } },
      listing: { select: { id: true, subject_name: true, course_code: true, status: true } },
    },
    orderBy: { created_at: "desc" },
  });

  const totalCount = sessions.length;
  const pendingCount = sessions.filter(s => s.status === 'pending').length;
  const approvedCount = sessions.filter(s => s.status === 'approved').length;
  const completedCount = sessions.filter(s => s.status === 'completed').length;

  const listingIds = [...new Set(sessions.map((s) => s.listing.id))];
  const bookingCounts = listingIds.length
    ? await prisma.tutoring_sessions.groupBy({
        by: ["listing_id"],
        where: { listing_id: { in: listingIds }, tutor_id: auth.id },
        _count: { id: true },
      })
    : [];
  const countByListing = new Map(
    bookingCounts.map((row) => [row.listing_id, row._count.id]),
  );

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <Link
          href="/tutor/dashboard"
          className="text-sm text-brand hover:underline"
        >
          ← Back to dashboard
        </Link>
        <div className="mt-3 space-y-2">
          <h1 className="display-title text-3xl font-extrabold text-ink">Session Requests</h1>
          <p className="text-sm text-ink-muted leading-relaxed">
            Open a session to view and manage every student booked on that listing.
          </p>
        </div>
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

      {sessions.length === 0 ? (
        <p className="text-ink-muted">No session requests yet.</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const totalOnListing = countByListing.get(s.listing.id) ?? 1;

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
                        {s.status === 'suspended' && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                            Session Suspended
                          </span>
                        )}
                        {s.listing.status === 'suspended' && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
                            Listing Suspended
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
                      {totalOnListing > 1 && (
                        <p className="text-xs text-brand font-medium">
                          {totalOnListing} students booked on this listing — open to manage all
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
    </div>
  );
}
