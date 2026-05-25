import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { TutorApprovalStatus } from "@prisma/client";
import { TutorStatusActions } from "@/components/TutorStatusActions";
import { countAdminActivityUnread } from "@/lib/notifications";

type Props = {
  searchParams: Promise<{
    status?: string;
  }>;
};

// Helper function to construct query links
const getHref = (status: string | null) => {
  if (!status) return "/admin/applications";
  return `/admin/applications?status=${status}`;
};

export default async function AdminApplicationsPage({ searchParams }: Props) {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");

  const { status } = await searchParams;

  const validStatuses: TutorApprovalStatus[] = ["pending", "approved", "rejected"];
  const statusFilter = validStatuses.includes(status as TutorApprovalStatus)
    ? (status as TutorApprovalStatus)
    : undefined;

  const [profiles, pendingCount, unreadActivityCount] = await Promise.all([
    prisma.tutor_profiles.findMany({
      where: {
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      include: {
        user: {
          select: {
            full_name: true,
            email: true,
          },
        },
      },
      orderBy: { created_at: "desc" },
    }),
    prisma.tutor_profiles.count({ where: { status: "pending" } }),
    countAdminActivityUnread(session.id),
  ]);


  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin" className="text-brand hover:underline text-sm font-medium">
          ← Back to Dashboard
        </Link>
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="display-title text-3xl">Tutor Applications</h1>
            {pendingCount > 0 && (
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-500 px-2 text-xs font-bold text-white">
                {pendingCount > 99 ? "99+" : pendingCount}
              </span>
            )}
          </div>
          <p className="mt-1 text-ink-muted">
            Assess and approve or reject tutor application profiles.
          </p>
          {unreadActivityCount > 0 && (
            <p className="mt-2 text-sm text-amber-700">
              {unreadActivityCount} unread notification
              {unreadActivityCount === 1 ? "" : "s"} in the bell for new accounts, profile
              changes, or listings — mark as read when reviewed.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-start gap-x-10 gap-y-4">
          <div className="space-y-2">
            <p className="section-label">Filter by Application Status</p>
            <div className="flex flex-wrap gap-1">
              {[
                { label: "All", value: null },
                { label: "Pending", value: "pending" },
                { label: "Approved", value: "approved" },
                { label: "Rejected", value: "rejected" },
              ].map((f) => (
                <Link
                  key={f.label}
                  href={getHref(f.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                    (status ?? null) === f.value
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
                <th className="px-4 py-3 font-semibold text-ink">Name</th>
                <th className="px-4 py-3 font-semibold text-ink">Email</th>
                <th className="px-4 py-3 font-semibold text-ink">Course</th>
                <th className="px-4 py-3 font-semibold text-ink">Year Level</th>
                <th className="px-4 py-3 font-semibold text-ink">Bio</th>
                <th className="px-4 py-3 font-semibold text-ink">Status</th>
                <th className="px-4 py-3 font-semibold text-right text-ink">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {profiles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-ink-muted">
                    No applications found matching the status filter.
                  </td>
                </tr>
              ) : (
                profiles.map((p) => (
                  <tr key={p.id} className="hover:bg-brand-soft/30 transition-colors">
                    <td className="px-4 py-3 font-medium text-ink">
                      <Link href={`/tutors/profile/${p.user_id}`} className="text-brand hover:underline">
                        {p.user.full_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{p.user.email}</td>
                    <td className="px-4 py-3 text-ink">{p.course || "N/A"}</td>
                    <td className="px-4 py-3 text-ink">{p.year_level || "N/A"}</td>
                    <td className="px-4 py-3 text-ink-muted max-w-xs truncate" title={p.bio || ""}>
                      {p.bio || "No biography provided."}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${
                        p.status === "approved" ? "bg-green-100 text-green-700" :
                        p.status === "rejected" ? "bg-red-100 text-red-700" :
                        "bg-amber-100 text-amber-700"
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <TutorStatusActions
                        tutorId={p.user_id}
                        currentStatus={p.status}
                        tutorName={p.user.full_name}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
