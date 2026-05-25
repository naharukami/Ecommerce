
import Link from "next/link";
import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  formatSessionDate,
  formatSessionTime,
} from "@/lib/session-datetime";
import {
  parseSessionStatusFilter,
  sessionStatusClassName,
  sessionStatusLabel,
  SESSION_STATUS_FILTERS,
} from "@/lib/session-status";
import { SessionStatusFilter } from "@/components/SessionStatusFilter";
import { getInitials } from "@/lib/profile";

type PageProps = {
  searchParams: Promise<{ status?: string }>;
};

function emptyMessage(statusFilter: ReturnType<typeof parseSessionStatusFilter>) {
  if (statusFilter === "all") {
    return "You have not requested any sessions yet.";
  }
  const label =
    SESSION_STATUS_FILTERS.find((f) => f.value === statusFilter)?.label ??
    statusFilter;
  return `No ${label.toLowerCase()} sessions found.`;
}

export default async function StudentSessionsPage({ searchParams }: PageProps) {
  const session = await getSession();
  if (!session || session.role !== "student") {
    redirect("/login");
  }

  const { status } = await searchParams;
  const statusFilter = parseSessionStatusFilter(status);

  const allStudentSessions = await prisma.tutoring_sessions.findMany({
    where: { student_id: session.id },
    select: { status: true },
  });

  const sessions = await prisma.tutoring_sessions.findMany({
    where: {
      student_id: session.id,
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    },
    include: {
      tutor: { select: { id: true, full_name: true } },
      listing: { select: { id: true, subject_name: true, course_code: true } },
    },
    orderBy: { created_at: "desc" },
  });

  // Calculate quick metrics
  const totalCount = allStudentSessions.length;
  const pendingCount = allStudentSessions.filter(s => s.status === 'pending').length;
  const approvedCount = allStudentSessions.filter(s => s.status === 'approved').length;
  const completedCount = allStudentSessions.filter(s => s.status === 'completed').length;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header and Title */}
      <div className="space-y-2">
        <h1 className="display-title text-3xl font-extrabold text-ink">My Sessions</h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          Manage your schedule, track request approvals, upload proof, and give feedback to your tutors.
        </p>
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

      {/* Modern Filter controls */}
      <div className="card-surface p-4 shadow-sm space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Filter by Status</p>
        <Suspense fallback={<div className="h-9" aria-hidden />}>
          <SessionStatusFilter />
        </Suspense>
      </div>

      {sessions.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-line rounded-2xl bg-card shadow-sm space-y-3">
          <h3 className="font-bold text-ink text-base">No sessions match filters</h3>
          <p className="text-sm text-ink-muted max-w-sm mx-auto px-4">
            {emptyMessage(statusFilter)}
          </p>
          {statusFilter !== "all" && (
            <Link href="/sessions" className="btn-ghost text-xs py-1.5 px-3 mt-1 shadow-sm hover:border-brand-hover">
              Show All Sessions
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-4">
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
                href={`/sessions/${s.id}`}
                className={`group relative block rounded-2xl border border-line/60 p-5 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5 duration-200 ${statusColorClass}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    {/* Tutor Avatar Circle */}
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-xs font-extrabold text-white shadow-sm border border-brand-light">
                      {getInitials(s.tutor.full_name)}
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
                        Tutor: <span className="text-ink font-semibold">{s.tutor.full_name}</span>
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
    </div>
  );
}
