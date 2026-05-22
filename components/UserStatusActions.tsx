"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { UserStatus } from "@prisma/client";

type Props = {
  userId: number;
  currentStatus: UserStatus;
  userName: string;
  currentAdminId: number;
};

export function UserStatusActions({ userId, currentStatus, userName, currentAdminId }: Props) {
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  const isSelf = userId === currentAdminId;

  const updateStatus = async (status: UserStatus, days?: number) => {
    const confirmMsg = status === "deactivated" 
      ? `Are you sure you want to DEACTIVATE ${userName}? They will no longer be able to log in.`
      : status === "suspended"
      ? `Are you sure you want to SUSPEND ${userName} for ${days} days?`
      : `Reactivate ${userName}'s account?`;

    if (!confirm(confirmMsg)) return;

    setIsPending(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, days }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.message || "Failed to update status");
      } else {
        router.refresh();
      }
    } catch {
      alert("An error occurred. Please try again.");
    } finally {
      setIsPending(false);
    }
  };

  const handleSuspend = () => {
    const daysStr = prompt(`How many days to suspend ${userName}?`, "7");
    if (daysStr === null) return;
    const days = parseInt(daysStr);
    if (isNaN(days) || days <= 0) {
      alert("Please enter a valid number of days.");
      return;
    }
    updateStatus("suspended", days);
  };

  return (
    <div className="flex items-center gap-2">
      {currentStatus !== "active" && (
        <button
          onClick={() => updateStatus("active")}
          disabled={isPending}
          className="text-[10px] font-bold uppercase tracking-wider text-green-600 hover:text-green-700 disabled:opacity-50"
        >
          Activate
        </button>
      )}
      {currentStatus === "active" && !isSelf && (
        <>
          <button
            onClick={handleSuspend}
            disabled={isPending}
            className="text-[10px] font-bold uppercase tracking-wider text-amber-600 hover:text-amber-700 disabled:opacity-50"
          >
            Suspend
          </button>
          <button
            onClick={() => updateStatus("deactivated")}
            disabled={isPending}
            className="text-[10px] font-bold uppercase tracking-wider text-red-600 hover:text-red-700 disabled:opacity-50"
          >
            Deactivate
          </button>
        </>
      )}
      {currentStatus === "suspended" && !isSelf && (
        <button
          onClick={() => updateStatus("deactivated")}
          disabled={isPending}
          className="text-[10px] font-bold uppercase tracking-wider text-red-600 hover:text-red-700 disabled:opacity-50"
        >
          Deactivate
        </button>
      )}
    </div>
  );
}
