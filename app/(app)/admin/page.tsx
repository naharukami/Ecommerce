import Link from "next/link";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { sessionStatusClassName, sessionStatusLabel } from "@/lib/session-status";
import { getBatchTutorsStats } from "@/lib/tutor-badges";

export default async function AdminPage() {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");

  const [stats, users, listings, sessions, tutors] = await Promise.all([
    Promise.all([
      prisma.users.count(),
      prisma.tutor_listings.count(),
      prisma.tutoring_sessions.count(),
      prisma.tutor_profiles.count({ where: { status: "pending" } }),
    ]).then(([users, listings, sessions, applications]) => ({ users, listings, sessions, applications })),
    prisma.users.findMany({
      select: {
        id: true,
        full_name: true,
        email: true,
        role: true,
        created_at: true,
      },
      orderBy: { created_at: "desc" },
      take: 20,
    }),
    prisma.tutor_listings.findMany({
      include: {
        tutor: { select: { full_name: true } },
      },
      orderBy: { created_at: "desc" },
      take: 20,
    }),
    prisma.tutoring_sessions.findMany({
      include: {
        student: { select: { id: true, full_name: true } },
        tutor: { select: { full_name: true } },
        listing: { select: { subject_name: true } },
      },
      orderBy: { created_at: "desc" },
      take: 20,
    }),
    prisma.users.findMany({
      where: { role: "tutor" },
      select: {
        id: true,
        full_name: true,
        email: true,
      },
    }),
  ]);

  const tutorIds = tutors.map((t) => t.id);
  const statsMap = await getBatchTutorsStats(tutorIds);
  const topTutors = tutors
    .map((t) => ({
      ...t,
      stats: statsMap[t.id] || { averageRating: 0, reviewCount: 0, isTopTutor: false },
    }))
    .filter((t) => t.stats.isTopTutor)
    .sort((a, b) => b.stats.averageRating - a.stats.averageRating || b.stats.reviewCount - a.stats.reviewCount);


  return (
    <div className="space-y-10">
      <div>
        <h1 className="display-title text-3xl">Admin Dashboard</h1>
        <p className="mt-2 text-ink-muted">
          Monitor users, listings, and tutoring sessions.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Link href="/admin/users" className="card-surface p-5 hover:bg-brand-soft/50 transition-colors">
          <p className="text-sm text-ink-muted">Users</p>
          <p className="mt-1 text-3xl font-bold">{stats.users}</p>
          <p className="mt-2 text-xs text-brand font-medium">View all users →</p>
        </Link>
        <Link href="/admin/applications" className="card-surface p-5 hover:bg-brand-soft/50 transition-colors relative">
          <p className="text-sm text-ink-muted">Applications</p>
          <p className="mt-1 text-3xl font-bold">{stats.applications}</p>
          {stats.applications > 0 && (
            <span className="absolute top-5 right-5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
          )}
          <p className="mt-2 text-xs text-brand font-medium">Review applications →</p>
        </Link>
        <Link href="/admin/listings" className="card-surface p-5 hover:bg-brand-soft/50 transition-colors">
          <p className="text-sm text-ink-muted">Listings</p>
          <p className="mt-1 text-3xl font-bold">{stats.listings}</p>
          <p className="mt-2 text-xs text-brand font-medium">View all listings →</p>
        </Link>
        <Link href="/admin/sessions" className="card-surface p-5 hover:bg-brand-soft/50 transition-colors">
          <p className="text-sm text-ink-muted">Sessions</p>
          <p className="mt-1 text-3xl font-bold">{stats.sessions}</p>
          <p className="mt-2 text-xs text-brand font-medium">View all sessions →</p>
        </Link>
        <Link
          href="#top-tutors-analytics"
          className="card-surface p-5 bg-amber-500/5 border border-amber-500/25 hover:bg-amber-500/10 transition-colors flex flex-col justify-between"
        >
          <div>
            <p className="text-sm text-amber-800 font-medium">★ Top Tutors</p>
            <p className="mt-1 text-3xl font-bold text-amber-600">{topTutors.length}</p>
          </div>
          <p className="mt-2 text-xs text-amber-700 font-medium">Reputation Incentive Badge →</p>
        </Link>
      </div>

      <AdminSection
        title="Recent users"
        viewAllHref="/admin/users"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2">Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-line">
                  <td className="py-2 pr-4">{u.full_name}</td>
                  <td className="py-2 pr-4">{u.email}</td>
                  <td className="py-2 capitalize">{u.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminSection>

      <AdminSection
        title="Recent listings"
        viewAllHref="/admin/listings"
      >
        <ul className="space-y-2 text-sm">
          {listings.map((l) => (
            <li key={l.id} className="flex justify-between gap-4">
              <span>
                {l.subject_name} — {l.tutor.full_name}
              </span>
              <span className="text-ink-muted capitalize">{l.status}</span>
            </li>
          ))}
        </ul>
      </AdminSection>

      <AdminSection
        title="Recent sessions"
        viewAllHref="/admin/sessions"
      >
        <div className="space-y-3">
          {sessions.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-card p-3 text-sm"
            >
              <div>
                <p className="font-medium">{s.listing.subject_name}</p>
                <p className="text-ink-muted">
                  <Link
                    href={`/students/profile/${s.student.id}`}
                    className="text-brand hover:underline"
                  >
                    {s.student.full_name}
                  </Link>{" "}
                  → {s.tutor.full_name}
                </p>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${sessionStatusClassName(s.status)}`}
              >
                {sessionStatusLabel(s.status)}
              </span>
            </div>
          ))}
        </div>
      </AdminSection>

      <AdminSection
        title="Top Tutors Analytics"
        id="top-tutors-analytics"
      >
        <div className="py-2">
          {topTutors.length === 0 ? (
            <p className="text-sm text-ink-muted italic">
              No tutors currently qualify for the &ldquo;Top Tutor&rdquo; status.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topTutors.map((t) => (
                <div
                  key={t.id}
                  className="panel-surface p-5 border border-amber-500/15 bg-gradient-to-br from-card to-amber-500/5 rounded-xl hover:shadow-md hover:border-amber-500/30 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-lg text-ink line-clamp-1">
                          {t.full_name}
                        </h3>
                        <p className="text-xs text-ink-muted mt-0.5">{t.email}</p>
                      </div>
                      <span className="shrink-0 inline-flex items-center gap-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-600 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                        ★ Top
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-6 py-3 border-y border-line text-center bg-brand-soft/10 rounded-lg">
                      <div>
                        <p className="text-[10px] text-ink-muted uppercase tracking-wider font-semibold">Rating</p>
                        <p className="text-lg font-extrabold text-amber-500 mt-0.5">
                          ⭐ {t.stats.averageRating.toFixed(1)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-ink-muted uppercase tracking-wider font-semibold">Reviews</p>
                        <p className="text-lg font-extrabold text-ink mt-0.5">
                          {t.stats.reviewCount}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <Link
                      href={`/tutors/profile/${t.id}?from=admin`}
                      className="btn-primary w-full text-center py-2 text-xs flex items-center justify-center gap-1.5"
                    >
                      View Tutor Profile →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </AdminSection>
    </div>
  );
}

function AdminSection({
  title,
  children,
  viewAllHref,
  id,
}: {
  title: string;
  children: React.ReactNode;
  viewAllHref?: string;
  id?: string;
}) {
  return (
    <section id={id} className="space-y-3 scroll-mt-20">
      <div className="flex items-center justify-between">
        <h2 className="display-title text-xl">{title}</h2>
        {viewAllHref && (
          <Link href={viewAllHref} className="text-sm text-brand font-medium hover:underline">
            View all
          </Link>
        )}
      </div>
      <div className="panel-surface p-4">
        {children}
      </div>
    </section>
  );
}
