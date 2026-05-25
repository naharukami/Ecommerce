"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SessionStatus } from "@prisma/client";
import { dispatchNotificationsUpdated } from "@/lib/notification-events";
import { sessionStatusClassName, sessionStatusLabel } from "@/lib/session-status";

export function SessionStatusControls({
  sessionId,
  currentStatus,
}: {
  sessionId: number;
  currentStatus: SessionStatus;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateStatus = async (newStatus: SessionStatus) => {
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(
          typeof data.message === "string"
            ? data.message
            : "Failed to update session status",
        );
        return;
      }

      dispatchNotificationsUpdated();
      router.refresh();
    } catch {
      setError("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (currentStatus === "suspended") {
    return (
      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-700">
        Suspended
      </span>
    );
  }

  if (currentStatus === "pending") {
    return (
      <div className="flex flex-col items-end gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => updateStatus("approved")}
            disabled={loading}
            className="rounded-lg bg-brand px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => updateStatus("declined")}
            disabled={loading}
            className="rounded-lg bg-card px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-red-600 ring-1 ring-inset ring-line hover:bg-brand-soft disabled:opacity-50 cursor-pointer"
          >
            Decline
          </button>
        </div>
        {error && <p className="max-w-[14rem] text-right text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  if (currentStatus === "approved") {
    return (
      <div className="flex flex-col items-end gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => updateStatus("completed")}
            disabled={loading}
            className="rounded-lg bg-brand px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-hover disabled:opacity-50 cursor-pointer"
          >
            Complete
          </button>
          <button
            type="button"
            onClick={() => updateStatus("cancelled")}
            disabled={loading}
            className="rounded-lg bg-card px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink-muted ring-1 ring-inset ring-line hover:bg-brand-soft disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
        </div>
        {error && <p className="max-w-[14rem] text-right text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <span
      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${sessionStatusClassName(
        currentStatus,
      )}`}
    >
      {sessionStatusLabel(currentStatus)}
    </span>
  );
}
