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
  SESSION_STATUS_FILTERS,
} from "@/lib/session-status";
import { SessionStatusFilter } from "@/components/SessionStatusFilter";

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
  return `No ${label.toLowerCase()} sessions.`;
}

export default async function StudentSessionsPage({ searchParams }: PageProps) {
  const session = await getSession();
  if (!session || session.role !== "student") {
    redirect("/login");
  }

  const { status } = await searchParams;
  const statusFilter = parseSessionStatusFilter(status);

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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="display-title text-3xl">My Sessions</h1>
        <p className="mt-2 text-ink-muted">
          Track your tutoring session requests.
        </p>
      </div>

      <Suspense fallback={<div className="h-9" aria-hidden />}>
        <SessionStatusFilter />
      </Suspense>

      {sessions.length === 0 ? (
        <p className="text-ink-muted">{emptyMessage(statusFilter)}</p>
      ) : (
        <div className="space-y-4">
          {sessions.map((s) => (
            <Link
              key={s.id}
              href={`/sessions/${s.id}`}
              className="block card-surface p-5 transition-colors hover:border-brand"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="font-semibold">{s.listing.subject_name}</h2>
                  <p className="text-sm text-ink-muted">
                    Tutor: {s.tutor.full_name}
                  </p>
                  {s.session_date && (
                    <p className="text-sm text-ink-muted">
                      {formatSessionDate(s.session_date)}
                      {s.session_time &&
                        ` at ${formatSessionTime(s.session_time)}`}
                    </p>
                  )}
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${sessionStatusClassName(s.status)}`}
                >
                  {s.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
