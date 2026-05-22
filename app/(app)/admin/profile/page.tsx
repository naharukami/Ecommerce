import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import Link from "next/link";
import { getInitials } from "@/lib/profile"; // Assuming getInitials is available

export default async function AdminProfilePage() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    redirect("/login");
  }

  const user = session; // Admin profile displays session info directly

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link href="/admin" className="text-sm text-brand hover:underline">
        ← Back to Admin Dashboard
      </Link>

      <section className="card-surface flex flex-wrap items-start justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand text-xl font-bold text-white">
            {getInitials(user.full_name)}
          </div>
          <div>
            <h1 className="display-title text-3xl">Admin profile</h1>
            <p className="mt-1 text-ink-muted">View your administrator details.</p>
            <span className="badge-brand mt-2">Administrator</span>
          </div>
        </div>
      </section>

      <ProfileSection title="Account information">
        <ProfileRow label="Full name" rawValue={user.full_name} />
        <ProfileRow label="Email" rawValue={user.email} />
        <ProfileRow label="Role" rawValue={user.role} />
      </ProfileSection>

      <section className="card-surface p-5">
        <LogoutButton />
      </section>
    </div>
  );
}

// These components are inspired by ProfileEditor's internal components for consistency.
// Ideally, these would be shared components if they are used in multiple places.
function ProfileSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card-surface overflow-hidden">
      <div className="profile-card-header px-5 py-3">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
      </div>
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

function ProfileRow({
  label,
  rawValue,
}: {
  label: string;
  rawValue: string;
}) {
  return (
    <div className="px-5 py-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
        {label}
      </p>
      <div className="profile-field px-4 py-3">
        <p className="text-sm leading-relaxed text-ink">
          {rawValue}
        </p>
      </div>
    </div>
  );
}
