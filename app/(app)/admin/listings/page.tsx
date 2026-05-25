// eslint-disable-next-line @typescript-eslint/no-unused-vars
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import type { ListingStatus } from "@prisma/client";
import { ListingStatusActions } from "@/components/ListingStatusActions";
import { SortLink } from "@/components/SortLink";

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    sort?: string;
  }>;
}) {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");

  const searchParamsResolved = await searchParams;
  const status = searchParamsResolved.status;
  const sort = searchParamsResolved.sort;

  const getHref = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (sort) params.set("sort", sort);

    Object.entries(newParams).forEach(([key, value]) => {
      if (value === null) params.delete(key);
      else params.set(key, value);
    });

    const query = params.toString();
    return query ? `/admin/listings?${query}` : "/admin/listings";
  };

  // Filter logic
  const validStatuses: ListingStatus[] = ["active", "inactive", "suspended"];
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const statusFilter = validStatuses.includes(status as ListingStatus)
    ? (status as ListingStatus)
    : undefined;

  // Sort logic
  const orderBy: any[] = [];
  if (sort === "subject_asc") orderBy.push({ subject_name: "asc" });
  else if (sort === "subject_desc") orderBy.push({ subject_name: "desc" });
  else if (sort === "tutor_asc") orderBy.push({ tutor: { full_name: "asc" } });
  else if (sort === "tutor_desc") orderBy.push({ tutor: { full_name: "desc" } });
  else if (sort === "rate_asc") orderBy.push({ rate_per_hour: "asc" });
  else if (sort === "rate_desc") orderBy.push({ rate_per_hour: "desc" });
  else if (sort === "date_asc") orderBy.push({ created_at: "asc" });
  else if (sort === "date_desc") orderBy.push({ created_at: "desc" });

  if (!sort || !sort.startsWith("date_")) {
    orderBy.push({ created_at: "desc" });
  }
  const listings = await prisma.tutor_listings.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
    },
    include: {
      tutor: { select: { full_name: true } },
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
          <h1 className="display-title text-3xl">Tutor Listings</h1>
          <p className="mt-1 text-ink-muted">
            Review and monitor all tutoring services offered on the platform.
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-x-10 gap-y-4">
          <div className="space-y-2">
            <p className="section-label">Filter by Status</p>
            <div className="flex flex-wrap gap-1">
              {[
                { label: "All", value: null },
                { label: "Active", value: "active" },
                { label: "Inactive", value: "inactive" },
                { label: "Suspended", value: "suspended" },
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
                  <SortLink label="Subject" field="subject" />
                </th>
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Tutor" field="tutor" />
                </th>
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Rate" field="rate" />
                </th>
                <th className="px-4 py-3 font-semibold text-ink">Status</th>
                <th className="px-4 py-3 font-semibold">
                  <SortLink label="Created" field="date" />
                </th>
                <th className="px-4 py-3 font-semibold text-right text-ink">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {listings.map((l) => (
                <tr key={l.id} className="hover:bg-brand-soft/30 transition-colors">
                  <td className="px-4 py-3 font-medium">{l.subject_name}</td>
                  <td className="px-4 py-3">{l.tutor.full_name}</td>
                  <td className="px-4 py-3">
                    {Number(l.rate_per_hour) === 0 ? "Free" : l.rate_per_hour ? `₱${l.rate_per_hour}/hr` : "N/A"}
                  </td>
                  <td className="px-4 py-3 capitalize">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                      l.status === 'active' ? 'bg-green-100 text-green-700' : 
                      l.status === 'suspended' ? 'bg-amber-100 text-amber-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted text-xs">
                    {l.created_at.toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end">
                      <ListingStatusActions 
                        listingId={l.id} 
                        currentStatus={l.status} 
                        subjectName={l.subject_name} 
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
