import Link from "next/link";
import type { SessionStatus } from "@prisma/client";
import { SessionStatusControls } from "@/components/SessionStatusControls";
import {
  formatSessionDate,
  formatSessionTime,
} from "@/lib/session-datetime";
export type TutorBookingRow = {
  id: number;
  status: SessionStatus;
  session_date: Date | null;
  session_time: Date | null;
  created_at: Date;
  student: {
    id: number;
    full_name: string;
  };
  review?: {
    id: number;
    rating: number;
    comment: string | null;
    created_at: Date;
  } | null;
};

type TutorListingBookingsProps = {
  bookings: TutorBookingRow[];
  highlightSessionId?: number;
};

export function TutorListingBookings({
  bookings,
  highlightSessionId,
}: TutorListingBookingsProps) {
  if (bookings.length === 0) {
    return (
      <p className="text-sm text-ink-muted">No students have booked this listing yet.</p>
    );
  }

  return (
    <div className="space-y-3">
      {bookings.map((booking) => {
        const isHighlighted = booking.id === highlightSessionId;

        return (
          <div
            key={booking.id}
            className={`panel-surface flex flex-wrap items-start justify-between gap-4 p-4 ${
              isHighlighted ? "ring-2 ring-brand" : ""
            }`}
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/tutor/sessions/${booking.id}/info`}
                  className="font-medium text-brand hover:underline"
                >
                  {booking.student.full_name}
                </Link>
                {isHighlighted && (
                  <span className="text-xs font-medium text-brand">
                    This booking
                  </span>
                )}
              </div>
              {booking.session_date && (
                <p className="text-sm text-ink-muted">
                  {formatSessionDate(booking.session_date)}
                  {booking.session_time &&
                    ` at ${formatSessionTime(booking.session_time)}`}
                </p>
              )}
              <p className="text-xs text-ink-muted">
                Requested {booking.created_at.toLocaleDateString()}
              </p>
              {booking.status === "completed" && (
                <div className="pt-2 mt-2 border-t border-line/60 space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    Student&apos;s Review & Feedback
                  </p>
                  {booking.review ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <svg
                            key={star}
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill={star <= booking.review!.rating ? "#F59E0B" : "none"}
                            stroke={star <= booking.review!.rating ? "#D97706" : "currentColor"}
                            strokeWidth="2"
                            className="text-amber-500"
                          >
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                          </svg>
                        ))}
                        <span className="text-xs font-semibold text-ink-muted ml-1.5">
                          {booking.review.rating} / 5
                        </span>
                      </div>
                      {booking.review.comment && (
                        <p className="text-sm text-ink-muted whitespace-pre-wrap pl-2 border-l-2 border-brand-soft">
                          {booking.review.comment}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-muted italic">No review submitted yet.</p>
                  )}
                </div>
              )}
              <div className="pt-2">
                <Link
                  href={`/tutor/sessions/${booking.id}/info`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover hover:underline"
                >
                  View Session Info & Proceedings
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
                  </svg>
                </Link>
              </div>
            </div>
            <SessionStatusControls
              sessionId={booking.id}
              currentStatus={booking.status}
            />
          </div>
        );
      })}
    </div>
  );
}
