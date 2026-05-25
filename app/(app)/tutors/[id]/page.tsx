import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeListing } from "@/lib/serialize";
import { ACTIVE_SESSION_STATUSES } from "@/lib/session-booking";
import { SessionRequestForm } from "@/components/SessionRequestForm";
import { getInitials } from "@/lib/profile";
import { getTutorRatingStats } from "@/lib/tutor-badges";

type PageProps = { params: Promise<{ id: string }> };

export default async function TutorListingPage({ params }: PageProps) {
  const { id } = await params;
  const listingId = Number(id);

  if (Number.isNaN(listingId)) notFound();

  const listing = await prisma.tutor_listings.findUnique({
    where: { id: listingId },
    include: {
      tutor: {
        select: {
          id: true,
          full_name: true,
          email: true,
          tutor_profiles: true,
        },
      },
    },
  });

  if (!listing) notFound();

  const data = serializeListing(listing);
  const profile = listing.tutor.tutor_profiles;
  const session = await getSession();
  const isFree = Number(data.rate_per_hour) === 0;
  const tutorStats = await getTutorRatingStats(listing.tutor.id);

  const existingBooking =
    session?.role === "student"
      ? await prisma.tutoring_sessions.findFirst({
          where: {
            student_id: session.id,
            listing_id: listing.id,
            status: { in: ACTIVE_SESSION_STATUSES },
          },
          select: { id: true, status: true },
        })
      : null;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Animated Back Link */}
      <Link 
        href="/tutors" 
        className="group inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-brand-hover transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:-translate-x-1 transition-transform">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
        Back to tutor listings
      </Link>

      {/* Premium Subject Header Card */}
      <div className="relative overflow-hidden card-surface p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {data.course_code && (
                <span className="inline-block bg-brand-light text-brand text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
                  {data.course_code}
                </span>
              )}
              <span className="inline-block bg-brand-soft text-brand-800 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
                Active Offer
              </span>
            </div>
            <h1 className="display-title text-3xl sm:text-4xl font-extrabold text-ink leading-tight">
              {data.subject_name}
            </h1>
          </div>

          {/* Pricing Tag */}
          <div className={`inline-flex flex-col items-center sm:items-end justify-center px-4 py-3 rounded-xl border shrink-0 ${
            isFree 
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300" 
              : "bg-brand-soft border-brand-light/60 text-brand"
          }`}>
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-75">Tutor Rate</span>
            <span className="text-2xl font-extrabold mt-0.5">
              {isFree ? "Free" : `₱${data.rate_per_hour}`}
            </span>
            {!isFree && <span className="text-[10px] font-semibold mt-0.5">per hour</span>}
          </div>
        </div>
      </div>

      {/* About the Tutor Card */}
      <section className="card-surface overflow-hidden shadow-sm">
        <div className="profile-card-header px-6 py-4 flex items-center justify-between gap-4 border-b border-line/50 bg-brand-soft/20">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-sm font-extrabold text-white shadow-sm border border-brand-light">
              {getInitials(listing.tutor.full_name)}
            </div>
            <div>
              <h2 className="font-bold text-ink leading-tight">{listing.tutor.full_name}</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <p className="text-xs text-ink-muted">Approved Peer Tutor</p>
                {tutorStats.isTopTutor && (
                  <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm">
                    ★ Top Tutor
                  </span>
                )}
              </div>
            </div>
          </div>
          <Link
            href={`/tutors/profile/${listing.tutor.id}`}
            className="text-xs font-bold text-brand hover:text-brand-hover hover:underline inline-flex items-center gap-1"
          >
            View full profile
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </Link>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            {profile?.course && (
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-ink-muted">Course & Year</p>
                <p className="text-sm font-semibold text-ink mt-0.5">
                  {profile.course} {profile.year_level ? `· ${profile.year_level}` : ""}
                </p>
              </div>
            )}
            {profile?.availability && (
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-ink-muted">General Availability</p>
                <p className="text-sm font-semibold text-ink mt-0.5">{profile.availability}</p>
              </div>
            )}
          </div>

          {profile?.bio && (
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-ink-muted">Tutor Bio</p>
              <p className="text-sm text-ink-muted whitespace-pre-wrap leading-relaxed mt-1 italic pl-3 border-l-2 border-brand-light">
                &ldquo;{profile.bio}&rdquo;
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Description */}
      {data.description && (
        <section className="card-surface p-6 shadow-sm">
          <h2 className="font-bold text-ink mb-3 text-lg uppercase tracking-wider text-xs">Listing description</h2>
          <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-wrap">{data.description}</p>
        </section>
      )}

      {/* Interactive Booking Module */}
      {session?.role === "student" ? (
        existingBooking ? (
          <div className="panel-surface border-amber-300 dark:border-amber-900/50 bg-amber-50/20 dark:bg-amber-950/20 p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              <h3 className="font-bold text-base">Active Booking Found</h3>
            </div>
            <p className="text-sm text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
              You already have a <span className="font-bold capitalize">{existingBooking.status}</span> booking request for this listing. You cannot book another session until the current request is finished or cancelled.
            </p>
            <Link
              href={`/sessions/${existingBooking.id}`}
              className="inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline mt-1"
            >
              View your booking status →
            </Link>
          </div>
        ) : (
          <SessionRequestForm listingId={listing.id} />
        )
      ) : session ? (
        <div className="panel-surface bg-line/10 p-6 text-center border-line/60 shadow-sm">
          <p className="text-sm text-ink-muted">
            💼 Only students can request tutoring sessions. Your account is registered as a <span className="font-bold capitalize">{session.role}</span>.
          </p>
        </div>
      ) : (
        <div className="panel-surface bg-brand-soft/20 p-6 text-center border-line/60 shadow-sm space-y-3">
          <p className="text-sm text-ink-muted">
            🔑 Sign in as a student to schedule an available slot and request a session with this tutor.
          </p>
          <Link href="/login" className="btn-primary mt-1 inline-block">
            Sign in as Student
          </Link>
        </div>
      )}
    </div>
  );
}
