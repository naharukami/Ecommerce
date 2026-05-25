import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatSessionDate, formatSessionTime } from "@/lib/session-datetime";
import { sessionStatusClassName, sessionStatusLabel } from "@/lib/session-status";
import { SessionProof } from "@/components/SessionProof";

type PageProps = { params: Promise<{ id: string }> };

export default async function TutorSessionInfoPage({ params }: PageProps) {
  const auth = await getSession();
  if (!auth || auth.role !== "tutor") redirect("/login");

  const { id } = await params;
  const sessionId = Number(id);
  if (Number.isNaN(sessionId)) notFound();

  const booking = await prisma.tutoring_sessions.findUnique({
    where: { id: sessionId },
    include: {
      student: {
        select: {
          id: true,
          full_name: true,
          email: true,
        },
      },
      listing: {
        select: {
          id: true,
          subject_name: true,
          course_code: true,
          rate_per_hour: true,
        },
      },
    },
  });

  if (!booking || booking.tutor_id !== auth.id) notFound();

  return (
    <div className="max-w-3xl space-y-8">
      <Link
        href={`/tutor/sessions/${booking.id}`}
        className="text-sm text-brand hover:underline"
      >
        ← Back to Bookings list
      </Link>

      <div>
        <span className="badge-brand text-xs font-semibold mb-2">
          Session Details
        </span>
        <h1 className="display-title text-3xl">{booking.listing.subject_name}</h1>
        {booking.listing.course_code && (
          <p className="mt-1 text-brand">{booking.listing.course_code}</p>
        )}
      </div>

      {/* Session Metadata Card */}
      <section className="card-surface p-6 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Booking Information</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
<<<<<<< Updated upstream
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Booked Student
=======
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">Student</p>
            <p className="font-medium">{booking.student.full_name}</p>
            <p className="text-sm text-ink-muted">{booking.student.email}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">Session Rate</p>
            <p className="font-medium">
              {Number(booking.listing.rate_per_hour) === 0 ? "Free" : booking.listing.rate_per_hour ? `₱${booking.listing.rate_per_hour} per hour` : "Free"}
>>>>>>> Stashed changes
            </p>
            <Link
              href={`/students/profile/${booking.student.id}`}
              className="font-medium text-brand hover:underline text-sm flex items-center gap-1"
            >
              {booking.student.full_name}
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              </svg>
            </Link>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Student Email
            </p>
            <p className="text-sm text-ink">{booking.student.email}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Preferred Date & Time
            </p>
            <p className="text-sm text-ink">
              {booking.session_date ? formatSessionDate(booking.session_date) : "Not set"}
              {booking.session_time && ` at ${formatSessionTime(booking.session_time)}`}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Hourly Rate
            </p>
            <p className="text-sm text-ink">
              ₱{booking.listing.rate_per_hour ? Number(booking.listing.rate_per_hour) : "Not set"}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
              Status
            </p>
            <span
              className={`inline-block rounded-full px-3 py-1 text-xs font-medium capitalize mt-1 ${sessionStatusClassName(booking.status)}`}
            >
              {sessionStatusLabel(booking.status)}
            </span>
          </div>
        </div>
      </section>

      {/* Session Proceedings and Proof Widget */}
      <SessionProof
        sessionId={booking.id}
        readOnly={false}
        initialNotes={booking.proof_notes}
        initialImage={booking.proof_image}
      />
    </div>
  );
}
