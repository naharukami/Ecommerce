"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ListingStatus } from "@prisma/client";

type Props = {
  listingId: number;
  currentStatus: ListingStatus;
  subjectName: string;
};

export function ListingStatusActions({ listingId, currentStatus, subjectName }: Props) {
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  const updateStatus = async (status: ListingStatus) => {
    const confirmMsg = status === "suspended"
      ? `Are you sure you want to SUSPEND the listing for "${subjectName}"?`
      : `Activate the listing for "${subjectName}"?`;

    if (!confirm(confirmMsg)) return;

    setIsPending(true);
    try {
      const res = await fetch(`/api/admin/listings/${listingId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.message || "Failed to update listing status");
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
      {currentStatus !== "active" && (
        <button
          onClick={() => updateStatus("active")}
          disabled={isPending}
          className="text-[10px] font-bold uppercase tracking-wider text-green-600 hover:text-green-700 disabled:opacity-50"
        >
          Activate
        </button>
      )}
      {currentStatus === "active" && (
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
