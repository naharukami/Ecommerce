"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { dispatchNotificationsUpdated } from "@/lib/notification-events";

import { sessionStatusLabel } from "@/lib/session-status";
import type { SessionStatus } from "@prisma/client";

const STATUSES = [
  "pending",
  "approved",
  "completed",
  "declined",
  "cancelled",
] as const satisfies readonly SessionStatus[];

export function SessionStatusSelect({
  sessionId,
  currentStatus,
}: {
  sessionId: number;
  currentStatus: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);

  const handleChange = async (newStatus: string) => {
    setStatus(newStatus);
    setLoading(true);

    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        dispatchNotificationsUpdated();
      }
      router.refresh();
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

  return (
    <select
      value={status}
      disabled={loading}
      onChange={(e) => handleChange(e.target.value)}
      className="rounded-md py-1 px-2 text-sm ring-1 ring-inset ring-line bg-card capitalize"
    >
      {STATUSES.map((s) => (
        <option key={s} value={s}>
          {sessionStatusLabel(s)}
        </option>
      ))}
    </select>
  );
}
