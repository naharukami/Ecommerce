"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { SessionStatus } from "@prisma/client";

type Props = {
  sessionId: number;
  currentStatus: SessionStatus;
  subjectName: string;
};

export function SessionStatusActions({ sessionId, currentStatus, subjectName }: Props) {
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  const updateStatus = async (status: SessionStatus) => {
    const confirmMsg = status === "suspended"
      ? `Are you sure you want to SUSPEND the session for "${subjectName}"?`
      : `Set the session for "${subjectName}" back to approved?`;

    if (!confirm(confirmMsg)) return;

    setIsPending(true);
    try {
      const res = await fetch(`/api/admin/sessions/${sessionId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.message || "Failed to update session status");
      } else {
        router.refresh();
      }
    } catch {
      alert("An error occurred. Please try again.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {currentStatus === "suspended" ? (
        <button
          onClick={() => updateStatus("approved")}
          disabled={isPending}
          className="text-[10px] font-bold uppercase tracking-wider text-green-600 hover:text-green-700 disabled:opacity-50"
        >
          Approve
        </button>
      ) : (
        <button
          onClick={() => updateStatus("suspended")}
          disabled={isPending}
          className="text-[10px] font-bold uppercase tracking-wider text-amber-600 hover:text-amber-700 disabled:opacity-50"
        >
          Suspend
        </button>
      )}
    </div>
  );
}
