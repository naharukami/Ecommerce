// eslint-disable-next-line @typescript-eslint/no-unused-vars
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { UserRole, UserStatus } from "@prisma/client";
import { UserStatusActions } from "@/components/UserStatusActions";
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

// SortLink component moved outside AdminUsersPage
const SortLink = ({ label, field }: SortLinkProps) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sort = searchParams.get("sort");

  const isAsc = sort === `${field}_asc`;
  const isDesc = sort === `${field}_desc` || (!sort && field === 'date');
  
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
    role?: string;
    sort?: string;
    status?: string;
  }>;
};

export default async function AdminUsersPage({ searchParams }: Props) {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");

  const { role, sort, status } = await searchParams;

  // Filter logic
  const validRoles: UserRole[] = ["student", "tutor", "admin"];
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const roleFilter = validRoles.includes(role as UserRole)
    ? (role as UserRole)
    : undefined;

  const validStatuses: UserStatus[] = ["active", "suspended", "deactivated"];
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const statusFilter = validStatuses.includes(status as UserStatus)
    ? (status as UserStatus)
    : undefined;

  // Sort logic
  const orderBy: Record<string, "asc" | "desc"> = { created_at: "desc" };
  if (sort === "name_asc") orderBy.full_name = "asc";
  if (sort === "name_desc") orderBy.full_name = "desc";
  if (sort === "email_asc") orderBy.email = "asc";
  if (sort === "email_desc") orderBy.email = "desc";
  if (sort === "date_asc") orderBy.created_at = "asc";
  if (sort === "date_desc") orderBy.created_at = "desc";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin" className="text-brand hover:underline text-sm font-medium">
          ← Back to Dashboard
        </Link>
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <h1 className="display-title text-3xl">Registered Users</h1>
          <p className="mt-1 text-ink-muted">
            Manage all student, tutor, and admin accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-x-10 gap-y-4">
          <div className="space-y-2">
            <p className="section-label">Filter by Role</p>
            <div className="flex flex-wrap gap-1">
              {[
                { label: "All", value: null },
                { label: "Students", value: "student" },
                { label: "Tutors", value: "tutor" },
                { label: "Admins", value: "admin" },
              ].map((f) => (
                <Link
                  key={f.label}
                  href={getHref({ role: f.value })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors ${
                    (role ?? null) === f.value
                      ? "bg-brand text-white ring-brand shadow-sm"
                      : "bg-card text-ink-muted ring-line hover:text-ink hover:bg-brand-soft"
                  }`}
                >
                  {f.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="section-label">Filter by Status</p>
            <div className="flex flex-wrap gap-1">
              {[
                { label: "All", value: null },
                { label: "Active", value: "active" },
                { label: "Suspended", value: "suspended" },
                { label: "Deactivated", value: "deactivated" },
              ].map((f) => (
                <Link
                  key={f.label}
                  href={getHref({ status: f.value })}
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
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Name" field="name" />
                </th>
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Email" field="email" />
                </th>
                <th className="px-4 py-3 font-semibold text-ink">Role</th>
                <th className="px-4 py-3 font-semibold text-ink">Status</th>
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Joined" field="date" />
                </th>
                <th className="px-4 py-3 font-semibold text-right text-ink">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-brand-soft/30 transition-colors">
                  <td className="px-4 py-3 font-medium">
                    {u.role === "student" || u.role === "tutor" ? (
                      <Link
                        href={u.role === "student" ? `/students/profile/${u.id}` : `/tutors/profile/${u.id}`}
                        className="text-brand hover:underline"
                      >
                        {u.full_name}
                      </Link>
                    ) : (
                      u.full_name
                    )}
                  </td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`badge-${u.role === 'admin' ? 'brand' : 'ink'} capitalize`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-0.5">
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${
                        u.status === 'active' ? 'text-green-600' : 
                        u.status === 'suspended' ? 'text-amber-600' : 
                        'text-red-600'
                      }`}>
                        {u.status}
                      </span>
                      {u.status === 'suspended' && u.suspended_until && (
                        <span className="text-[10px] text-ink-muted">
                          Until {u.suspended_until.toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
                    {u.created_at.toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end">
                      <UserStatusActions 
                        userId={u.id} 
                        currentStatus={u.status} 
                        userName={u.full_name}
                        currentAdminId={session.id}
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
