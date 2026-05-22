import Link from "next/link";
import { displayValue, getInitials } from "@/lib/profile";

type TutorListingSummary = {
  id: number;
  subject_name: string;
  course_code: string | null;
  rate_per_hour: number | null;
};

type TutorProfileViewProps = {
  tutor: {
    id: number;
    full_name: string;
    tutor_profiles: {
      bio: string | null;
      course: string | null;
      year_level: string | null;
      availability: string | null;
    } | null;
  };
  listings?: TutorListingSummary[];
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

export function TutorProfileView({
  tutor,
  listings = [],
  backHref = "/tutors",
  backLabel = "← Back to listings",
}: TutorProfileViewProps) {
  const profile = tutor.tutor_profiles;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {backHref && (
        <Link href={backHref} className="text-sm text-brand hover:underline">
          {backLabel}
        </Link>
      )}

      <section className="card-surface flex items-center gap-4 p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand text-xl font-bold text-white">
          {getInitials(tutor.full_name)}
        </div>
        <div>
          <h1 className="display-title text-3xl">{tutor.full_name}</h1>
          <p className="mt-1 text-ink-muted">Tutor at Bicol University</p>
          <span className="badge-brand mt-2">Tutor</span>
        </div>
      </section>

      <section className="card-surface overflow-hidden">
        <div className="profile-card-header px-5 py-3">
          <h2 className="text-sm font-semibold text-ink">Tutoring details</h2>
        </div>
        <div className="divide-y divide-line">
          <ProfileDetail label="Course / program" value={profile?.course} />
          <ProfileDetail label="Year level" value={profile?.year_level} />
          <ProfileDetail label="Availability" value={profile?.availability} />
          <ProfileDetail label="Bio" value={profile?.bio} multiline />
        </div>
      </section>

      {listings.length > 0 && (
        <section className="space-y-3">
          <h2 className="px-1 font-semibold text-lg">Active listings</h2>
          <div className="space-y-3">
            {listings.map((listing) => (
              <Link
                key={listing.id}
                href={`/tutors/${listing.id}`}
                className="block card-surface p-4 transition-colors hover:border-brand"
              >
                <p className="font-medium">{listing.subject_name}</p>
                {listing.course_code && (
                  <p className="mt-1 text-sm text-brand">{listing.course_code}</p>
                )}
                {listing.rate_per_hour != null && (
                  <p className="mt-2 text-sm text-ink-muted">
                    ₱{listing.rate_per_hour} per hour
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
