import type { SessionStatus } from "@prisma/client";
import { formatSessionDate, formatSessionTime } from "@/lib/session-datetime";
import { sessionStatusClassName, sessionStatusLabel } from "@/lib/session-status";

type SessionBookingDetailsProps = {
  sessionDate: Date | null;
  sessionTime: Date | null;
  status: SessionStatus;
};

export function SessionBookingDetails({
  sessionDate,
  sessionTime,
  status,
}: SessionBookingDetailsProps) {
  return (
    <section className="panel-surface space-y-4 p-5">
      <h3 className="font-semibold">Your booking</h3>
      <div className="space-y-3">
        <div>
          <p className="mb-1 text-sm font-medium">Preferred date</p>
          <p className="rounded-md bg-brand-soft px-3 py-2 text-sm text-ink ring-1 ring-inset ring-line">
            {sessionDate ? formatSessionDate(sessionDate) : "Not set"}
          </p>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">Preferred time</p>
          <p className="rounded-md bg-brand-soft px-3 py-2 text-sm text-ink ring-1 ring-inset ring-line">
            {sessionTime ? formatSessionTime(sessionTime) : "Not set"}
          </p>
        </div>
        <div>
          <p className="mb-1 text-sm font-medium">Status</p>
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-medium capitalize ${sessionStatusClassName(status)}`}
          >
            {sessionStatusLabel(status)}
          </span>
        </div>
      </div>
    </section>
  );
}
