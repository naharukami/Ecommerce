import Link from "next/link";
import { displayValue, getInitials } from "@/lib/profile";

type StudentProfileViewProps = {
  student: {
    id: number;
    full_name: string;
    student_profiles: {
      bio: string | null;
      course: string | null;
      year_level: string | null;
    } | null;
  };
  backHref?: string;
  backLabel?: string;
};

function ProfileDetail({
  label,
  value,
  multiline,
}: {
  label: string;
  value: string | null | undefined;
  multiline?: boolean;
}) {
  const text = displayValue(value);
  const isEmpty = text === "Not set";

  return (
    <div className="px-5 py-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
        {label}
      </p>
      <div className="profile-field px-4 py-3">
        <p
          className={`text-sm leading-relaxed ${
            isEmpty ? "italic text-ink-muted" : "text-ink"
          } ${multiline ? "whitespace-pre-wrap" : ""}`}
        >
          {text}
        </p>
      </div>
    </div>
  );
}

export function StudentProfileView({
  student,
  backHref = "/tutor/dashboard",
  backLabel = "← Back to dashboard",
}: StudentProfileViewProps) {
  const profile = student.student_profiles;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {backHref && (
        <Link href={backHref} className="text-sm text-brand hover:underline">
          {backLabel}
        </Link>
      )}

      <section className="card-surface flex items-center gap-4 p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand text-xl font-bold text-white">
          {getInitials(student.full_name)}
        </div>
        <div>
          <h1 className="display-title text-3xl">{student.full_name}</h1>
          <p className="mt-1 text-ink-muted">Student at Bicol University</p>
          <span className="badge-brand mt-2">Student</span>
        </div>
      </section>

      <section className="card-surface overflow-hidden">
        <div className="profile-card-header px-5 py-3">
          <h2 className="text-sm font-semibold text-ink">Academic details</h2>
        </div>
        <div className="divide-y divide-line">
          <ProfileDetail label="Course / program" value={profile?.course} />
          <ProfileDetail label="Year level" value={profile?.year_level} />
          <ProfileDetail label="Bio" value={profile?.bio} multiline />
        </div>
      </section>
    </div>
  );
}
