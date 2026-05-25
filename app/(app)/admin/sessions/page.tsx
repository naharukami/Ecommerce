import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  sessionStatusClassName,
  sessionStatusLabel,
  SESSION_STATUS_FILTERS,
} from "@/lib/session-status";
import { formatSessionDate, formatSessionTime } from "@/lib/session-datetime";
import type { SessionStatus } from "@prisma/client";
import { SessionStatusActions } from "@/components/SessionStatusActions";
import { SortLink } from "@/components/SortLink";

type Props = {
  searchParams: Promise<{
    status?: string;
    sort?: string;
  }>;
};

export default async function AdminSessionsPage({ searchParams }: Props) {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");

  const { status, sort } = await searchParams;

  const getHref = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (sort) params.set("sort", sort);

    Object.entries(newParams).forEach(([key, value]) => {
      if (value === null) params.delete(key);
      else params.set(key, value);
    });

    const query = params.toString();
    return query ? `/admin/sessions?${query}` : "/admin/sessions";
  };

  // Filter logic
  const validStatuses = [...SESSION_STATUS_FILTERS.map(f => f.value), 'suspended'];
  const statusFilter = (status && validStatuses.includes(status as SessionStatus) && status !== 'all')
    ? (status as SessionStatus)
    : undefined;

  // Sort logic
  const orderBy: any[] = [];
  if (sort === "subject_asc") orderBy.push({ listing: { subject_name: "asc" } });
  else if (sort === "subject_desc") orderBy.push({ listing: { subject_name: "desc" } });
  else if (sort === "student_asc") orderBy.push({ student: { full_name: "asc" } });
  else if (sort === "student_desc") orderBy.push({ student: { full_name: "desc" } });
  else if (sort === "tutor_asc") orderBy.push({ tutor: { full_name: "asc" } });
  else if (sort === "tutor_desc") orderBy.push({ tutor: { full_name: "desc" } });
  else if (sort === "date_asc") orderBy.push({ session_date: "asc" });
  else if (sort === "date_desc") orderBy.push({ session_date: "desc" });
  else if (sort === "created_asc") orderBy.push({ created_at: "asc" });
  else if (sort === "created_desc") orderBy.push({ created_at: "desc" });

  if (!sort || !sort.startsWith("created_")) {
    orderBy.push({ created_at: "desc" });
  }

  const sessions = await prisma.tutoring_sessions.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
    },
    include: {
      student: { select: { id: true, full_name: true } },
      tutor: { select: { full_name: true } },
      listing: { select: { subject_name: true } },
    },
    orderBy,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin" className="text-brand hover:underline text-sm font-medium">
          ← Back to Dashboard
        </Link>
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <h1 className="display-title text-3xl">Tutoring Sessions</h1>
          <p className="mt-1 text-ink-muted">
            Monitor all scheduled and requested tutoring sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-x-10 gap-y-4">
          <div className="space-y-2">
            <p className="section-label">Filter by Status</p>
            <div className="flex flex-wrap gap-1">
              {SESSION_STATUS_FILTERS.map((f) => (
                <Link
                  key={f.label}
                  href={getHref({ status: f.value })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                    (status ?? 'all') === f.value
                      ? "bg-brand text-white ring-brand shadow-sm"
                      : "bg-card text-ink-muted ring-line hover:text-ink hover:bg-brand-soft"
                  }`}
                >
                  {f.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="panel-surface overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left bg-brand-soft">
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Subject" field="subject" />
                </th>
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Student" field="student" />
                </th>
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Tutor" field="tutor" />
                </th>
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Schedule" field="date" />
                </th>
                <th className="px-4 py-3 font-semibold text-ink">Status</th>
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Created" field="created" />
                </th>
                <th className="px-4 py-3 font-semibold text-right text-ink">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sessions.map((s) => (
                <tr key={s.id} className="hover:bg-brand-soft/30 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium">{s.listing.subject_name}</p>
                    <p className="text-[10px] text-ink-muted uppercase tracking-wider">ID: {s.id}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/students/profile/${s.student.id}`} className="hover:underline hover:text-brand transition-colors">
                      {s.student.full_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{s.tutor.full_name}</td>
                  <td className="px-4 py-3">
                    {s.session_date ? (
                      <div className="text-xs">
                        <p className="font-medium">{formatSessionDate(s.session_date)}</p>
                        <p className="text-ink-muted">{s.session_time ? formatSessionTime(s.session_time) : "Any time"}</p>
                      </div>
                    ) : (
                      <span className="text-ink-muted text-xs">Flexible</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide ${s.status === 'suspended' ? 'bg-amber-100 text-amber-700' : sessionStatusClassName(s.status)}`}>
                      {sessionStatusLabel(s.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted text-xs">
                    {s.created_at.toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end">
                      <SessionStatusActions 
                        sessionId={s.id} 
                        currentStatus={s.status} 
                        subjectName={s.listing.subject_name} 
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
