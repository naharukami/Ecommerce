"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import type { ListingStatus } from "@prisma/client";
import { Toast } from "@/components/Toast";

type Props = {
  listingId: number;
  currentStatus: ListingStatus;
  subjectName: string;
};

type PendingAction = "active" | "suspended";

type ToastState = {
  message: string;
  variant: "success" | "error";
};

const actionMeta: Record<
  PendingAction,
  { title: string; description: string; confirmLabel: string; confirmClass: string }
> = {
  active: {
    title: "Activate listing?",
    description: "This listing will be visible to students in Find Tutors.",
    confirmLabel: "Activate",
    confirmClass: "bg-green-600 hover:bg-green-700",
  },
  suspended: {
    title: "Suspend listing?",
    description: "This listing will be hidden from students until you activate it again.",
    confirmLabel: "Suspend",
    confirmClass: "bg-amber-600 hover:bg-amber-700",
  },
};

export function ListingStatusActions({ listingId, currentStatus, subjectName }: Props) {
  const titleId = useId();
  const [isPending, setIsPending] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [dialogError, setDialogError] = useState("");
  const [toast, setToast] = useState<ToastState | null>(null);
  const router = useRouter();

  const dialogOpen = pendingAction !== null;
  const dismissToast = useCallback(() => setToast(null), []);

  const closeDialog = useCallback(() => {
    if (!isPending) {
      setPendingAction(null);
      setDialogError("");
    }
  }, [isPending]);

  useEffect(() => {
    if (!dialogOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDialog();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [dialogOpen, closeDialog]);

  const openDialog = (action: PendingAction) => {
    setDialogError("");
    setPendingAction(action);
  };

  const showSuccess = (message: string) => {
    setPendingAction(null);
    setDialogError("");
    setToast({ message, variant: "success" });
    router.refresh();
  };

  const handleConfirm = async () => {
    if (!pendingAction) return;

    setIsPending(true);
    setDialogError("");

    try {
      const res = await fetch(`/api/admin/listings/${listingId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: pendingAction }),
      });

      if (!res.ok) {
        const data = await res.json();
        setDialogError(data.message || "Failed to update listing status");
        return;
      }

      if (pendingAction === "active") {
        showSuccess(`"${subjectName}" is now active.`);
      } else {
        showSuccess(`"${subjectName}" has been suspended.`);
      }
    } catch {
      setDialogError("An error occurred. Please try again.");
    } finally {
      setIsPending(false);
    }
  };

  const meta = pendingAction ? actionMeta[pendingAction] : null;

  return (
    <>
      <div className="flex items-center gap-2">
        {currentStatus !== "active" && (
          <button
            type="button"
            onClick={() => openDialog("active")}
            disabled={isPending}
            className="text-[10px] font-bold uppercase tracking-wider text-green-600 hover:text-green-700 disabled:opacity-50"
          >
            Activate
          </button>
        )}
        {currentStatus === "active" && (
          <button
            type="button"
            onClick={() => openDialog("suspended")}
            disabled={isPending}
            className="text-[10px] font-bold uppercase tracking-wider text-amber-600 hover:text-amber-700 disabled:opacity-50"
          >
            Suspend
          </button>
        )}
      </div>

      {dialogOpen && meta && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <button
            type="button"
            className="absolute inset-0 bg-ink/40"
            aria-label="Close dialog"
            onClick={closeDialog}
            disabled={isPending}
          />
          <div className="card-surface relative z-10 w-full max-w-md p-6 text-left shadow-lg">
            <h3 id={titleId} className="display-title text-xl text-left">
              {meta.title}
            </h3>
            <p className="mt-2 text-sm font-medium text-ink">{subjectName}</p>
            <p className="mt-1 text-sm text-ink-muted">{meta.description}</p>

            {dialogError && (
              <p className="mt-3 text-left text-sm text-red-600">{dialogError}</p>
            )}

            <div className="mt-6 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={closeDialog}
                disabled={isPending}
                className="btn-ghost disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isPending}
                className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors disabled:opacity-50 ${meta.confirmClass}`}
              >
                {isPending ? "Saving…" : meta.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={dismissToast} />
      )}
    </>
  );
}
