// eslint-disable-next-line @typescript-eslint/no-unused-vars
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { sessionStatusClassName, SESSION_STATUS_FILTERS } from "@/lib/session-status";
import { formatSessionDate, formatSessionTime } from "@/lib/session-datetime";
import type { SessionStatus } from "@prisma/client";
import { SessionStatusActions } from "@/components/SessionStatusActions";
import { usePathname, useSearchParams } from "next/navigation";

// Helper function to construct URLs for sorting and filtering
const getHref = (
  pathname: string,
  currentSearchParams: URLSearchParams,
  newParams: Record<string, string | null>,
) => {
  const params = new URLSearchParams(currentSearchParams.toString());

  Object.entries(newParams).forEach(([key, value]) => {
    if (value === null) params.delete(key);
    else params.set(key, value);
  });

  const queryString = params.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
};

type SortLinkProps = {
  label: string;
  field: string;
};

// SortLink component moved outside AdminSessionsPage
const SortLink = ({ label, field }: SortLinkProps) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sort = searchParams.get("sort");

  const isAsc = sort === `${field}_asc`;
  const isDesc = sort === `${field}_desc` || (!sort && field === 'created');
  
  let nextSort = `${field}_asc`;
  if (isAsc) nextSort = `${field}_desc`;
  else if (isDesc) nextSort = `${field}_asc`;

  return (
    <Link 
      href={getHref(pathname, searchParams, { sort: nextSort })}
      className="group inline-flex items-center gap-1.5 hover:text-brand transition-colors"
    >
      {label}
      <svg 
        width="10" 
        height="10" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        strokeWidth="4" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        className={`transition-all duration-200 ${
          isAsc ? "text-brand" : 
          isDesc ? "text-brand rotate-180" : 
          "text-ink-muted/20 group-hover:text-ink-muted/50"
        }`}
      >
        <path d="m18 15-6-6-6 6" />
      </svg>
    </Link>
  );
};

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

  // Filter logic
  const validStatuses = [...SESSION_STATUS_FILTERS.map(f => f.value), 'suspended'];
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const statusFilter = (status && validStatuses.includes(status as SessionStatus) && status !== 'all')
    ? (status as SessionStatus)
    : undefined;

  // Sort logic
  const orderBy: Record<string, "asc" | "desc" | { full_name: "asc" | "desc" } | { subject_name: "asc" | "desc" }> = { created_at: "desc" };
  if (sort === "subject_asc") orderBy.listing = { subject_name: "asc" };
  if (sort === "subject_desc") orderBy.listing = { subject_name: "desc" };
  if (sort === "student_asc") orderBy.student = { full_name: "asc" };
  if (sort === "student_desc") orderBy.student = { full_name: "desc" };
  if (sort === "tutor_asc") orderBy.tutor = { full_name: "asc" };
  if (sort === "tutor_desc") orderBy.tutor = { full_name: "desc" };
  if (sort === "date_asc") orderBy.session_date = "asc";
  if (sort === "date_desc") orderBy.session_date = "desc";
  if (sort === "created_asc") orderBy.created_at = "asc";
  if (sort === "created_desc") orderBy.created_at = "desc";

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
                      {s.status}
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
