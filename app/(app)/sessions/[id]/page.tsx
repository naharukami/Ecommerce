import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { serializeListing } from "@/lib/serialize";
import { SessionBookingDetails } from "@/components/SessionBookingDetails";
import { SessionCancelButton } from "@/components/SessionCancelButton";
import { SessionProof } from "@/components/SessionProof";
import { SessionReviewForm } from "@/components/SessionReviewForm";
import { getInitials } from "@/lib/profile";
import { sessionStatusClassName, sessionStatusLabel } from "@/lib/session-status";


type PageProps = { params: Promise<{ id: string }> };

export default async function SessionDetailPage({ params }: PageProps) {
  const auth = await getSession();
  if (!auth || auth.role !== "student") {
    redirect("/login");
  }

  const { id } = await params;
  const sessionId = Number(id);
  if (Number.isNaN(sessionId)) notFound();

  const booking = await prisma.tutoring_sessions.findUnique({
    where: { id: sessionId },
    include: {
      review: true,
      listing: {
        select: {
          status: true,
          subject_name: true,
          course_code: true,
          rate_per_hour: true,
          description: true,
          id: true,
          tutor: {
            select: {
              id: true,
              full_name: true,
              tutor_profiles: true,
            },
          },
        },
      },
    },
  });

  if (!booking || booking.student_id !== auth.id) notFound();

  const listing = booking.listing;
  const data = serializeListing(listing);
  const profile = listing.tutor.tutor_profiles;
  const isFree = Number(data.rate_per_hour) === 0;
  const canCancel =
    booking.status === "pending" || booking.status === "approved";

  // Calculate booking progress timeline steps
  const steps = [
    { label: "Requested", active: true },
    { label: "Approved", active: booking.status !== "pending" && booking.status !== "declined" && booking.status !== "cancelled" },
    { label: "Proof Uploaded", active: booking.status === "completed" || (booking.status === "approved" && booking.proof_image !== null) },
    { label: "Completed", active: booking.status === "completed" },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Animated Back Link */}
      <Link 
        href="/sessions" 
        className="group inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-brand-hover transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="group-hover:-translate-x-1 transition-transform">
          <line x1="19" y1="12" x2="5" y2="12"></line>
          <polyline points="12 19 5 12 12 5"></polyline>
        </svg>
        Back to my sessions
      </Link>

      {/* Horizontal Progress Timeline Tracker */}
      <div className="card-surface p-6 shadow-sm">
        <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-6 text-center sm:text-left">Booking Progress</h2>
        <div className="relative flex flex-col sm:flex-row items-center justify-between gap-6 sm:gap-2">
          {/* Progress bar line */}
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-line -translate-y-1/2 hidden sm:block z-0" />
          
          {steps.map((step, index) => {
            const isCompleted = step.active;
            const isCancelled = booking.status === "cancelled" || booking.status === "declined";
            const circleColor = isCancelled && index > 0
              ? "bg-red-100 border-red-300 text-red-700" 
              : isCompleted 
                ? "bg-brand text-white border-brand shadow-sm scale-110" 
                : "bg-card border-line text-ink-muted";

            return (
              <div key={index} className="flex sm:flex-col items-center gap-3 sm:gap-2 z-10 w-full sm:w-auto">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-all duration-300 ${circleColor}`}>
                  {isCancelled && index > 0 ? "✕" : index + 1}
                </div>
                <span className={`text-xs font-semibold ${isCompleted ? "text-brand" : "text-ink-muted"}`}>
                  {isCancelled && index > 0 && index === steps.length - 1 ? "Cancelled" : step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Premium Session Header Card */}
      <div className="relative overflow-hidden card-surface p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {data.course_code && (
                <span className="inline-block bg-brand-light text-brand text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md">
                  {data.course_code}
                </span>
              )}
              <span className={`inline-block text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md capitalize ${sessionStatusClassName(booking.status)}`}>
                {sessionStatusLabel(booking.status)}
              </span>
            </div>
            <h1 className="display-title text-3xl sm:text-4xl font-extrabold text-ink leading-tight">
              {data.subject_name}
            </h1>
            {listing.status === 'suspended' && (
              <p className="flex items-center gap-1.5 text-xs font-bold text-amber-700 mt-1">
                ⚠️ This tutor listing has been suspended.
              </p>
            )}
          </div>

          {/* Pricing Tag */}
          <div className={`inline-flex flex-col items-center sm:items-end justify-center px-4 py-3 rounded-xl border shrink-0 ${
            isFree 
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300" 
              : "bg-brand-soft border-brand-light/60 text-brand"
          }`}>
            <span className="text-[10px] uppercase font-bold tracking-wider opacity-75">Session Cost</span>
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
              <p className="text-xs text-ink-muted mt-0.5">Approved Peer Tutor</p>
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
                <p className="text-[10px] uppercase font-bold tracking-wider text-ink-muted">Availability</p>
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

      {/* Booking Date and Status Box */}
      <SessionBookingDetails
        sessionDate={booking.session_date}
        sessionTime={booking.session_time}
        status={booking.status}
      />

<<<<<<< Updated upstream
      <SessionProof
        sessionId={booking.id}
        readOnly={true}
        initialNotes={booking.proof_notes}
        initialImage={booking.proof_image}
      />

=======
      {/* Proceedings Proof block */}
      {(booking.status === "approved" || booking.status === "completed") && (
        <SessionProof
          sessionId={booking.id}
          readOnly={true}
          initialNotes={booking.proof_notes}
          initialImage={booking.proof_image}
        />
      )}
>>>>>>> Stashed changes

      {/* Review Feedback Section */}
      {booking.status === "completed" && (
        <div className="mt-6">
          {booking.review ? (
            <div className="card-surface p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-line/45">
                <h3 className="text-sm font-bold text-ink uppercase tracking-wider">Your Review</h3>
                <span className="text-xs text-ink-muted font-medium">Submitted</span>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <svg
                    key={star}
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill={star <= booking.review!.rating ? "#F59E0B" : "none"}
                    stroke={star <= booking.review!.rating ? "#D97706" : "currentColor"}
                    strokeWidth="2.5"
                    className="text-amber-500"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                ))}
                <span className="text-sm font-bold text-ink-muted ml-2">
                  {booking.review.rating} / 5
                </span>
              </div>
              {booking.review.comment && (
                <p className="text-sm text-ink-muted whitespace-pre-wrap pl-3.5 border-l-2 border-brand-light leading-relaxed italic">
                  &ldquo;{booking.review.comment}&rdquo;
                </p>
              )}
            </div>
          ) : (
            <SessionReviewForm sessionId={booking.id} />
          )}
        </div>
      )}

      {/* Cancellation section */}
      {canCancel ? (
        <section className="bg-red-50/20 dark:bg-brand-light border border-red-200 dark:border-brand/35 rounded-2xl p-6 shadow-sm space-y-3">
          <h3 className="font-bold text-red-800 dark:text-brand text-sm uppercase tracking-wider">Cancel Booking</h3>
          <p className="text-xs text-red-700/80 dark:text-ink/90 leading-relaxed">
            Need to change your plans? You can cancel this session request before it starts. This action is permanent.
          </p>
          <SessionCancelButton
            sessionId={booking.id}
            redirectTo="/sessions"
            fullWidth
          />
        </section>
      ) : null}
    </div>
  );
}
