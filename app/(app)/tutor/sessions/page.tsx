import Link from "next/link";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  formatSessionDate,
  formatSessionTime,
} from "@/lib/session-datetime";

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
    <div className="space-y-8">
      <div>
        <Link
          href="/tutor/dashboard"
          className="text-sm text-brand hover:underline"
        >
          ← Back to dashboard
        </Link>
        <h1 className="mt-3 display-title text-3xl">Session requests</h1>
        <p className="mt-2 text-ink-muted">
          Open a session to view and manage every student booked on that listing.
        </p>
      </div>

      {sessions.length === 0 ? (
        <p className="text-ink-muted">No session requests yet.</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => {
            const totalOnListing = countByListing.get(s.listing.id) ?? 1;

            return (
              <Link
                key={s.id}
                href={`/tutor/sessions/${s.id}`}
                className={`block card-surface p-5 transition-colors hover:border-brand ${
                  s.status === 'suspended' ? 'border-amber-300 bg-amber-50/30' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold">{s.listing.subject_name}</h2>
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
                    {s.listing.course_code && (
                      <p className="text-sm text-brand">{s.listing.course_code}</p>
                    )}
                    <p className="text-sm text-ink-muted">
                      Student: {s.student.full_name}
                    </p>
                    {s.session_date && (
                      <p className="text-sm text-ink-muted">
                        {formatSessionDate(s.session_date)}
                        {s.session_time &&
                          ` at ${formatSessionTime(s.session_time)}`}
                      </p>
                    )}
                    {totalOnListing > 1 && (
                      <p className="text-xs text-brand">
                        {totalOnListing} students booked on this listing — open
                        to manage all
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
