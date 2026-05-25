"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import type { UserStatus } from "@prisma/client";
import { Toast } from "@/components/Toast";

type Props = {
  userId: number;
  currentStatus: UserStatus;
  userName: string;
  currentAdminId: number;
};

type PendingAction = "activate" | "deactivate" | "suspend";

type ToastState = {
  message: string;
  variant: "success" | "error";
};

const actionMeta: Record<
  PendingAction,
  { title: string; description: string; confirmLabel: string; confirmClass: string }
> = {
  activate: {
    title: "Reactivate account?",
    description: "This user will be able to log in and use the platform again.",
    confirmLabel: "Reactivate",
    confirmClass: "bg-green-600 hover:bg-green-700",
  },
  deactivate: {
    title: "Deactivate account?",
    description: "They will no longer be able to log in. You can reactivate them later.",
    confirmLabel: "Deactivate",
    confirmClass: "bg-red-600 hover:bg-red-700",
  },
  suspend: {
    title: "Suspend account?",
    description: "Choose how long this user should be blocked from logging in.",
    confirmLabel: "Suspend",
    confirmClass: "bg-amber-600 hover:bg-amber-700",
  },
};

export function UserStatusActions({ userId, currentStatus, userName, currentAdminId }: Props) {
  const titleId = useId();
  const [isPending, setIsPending] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [suspendDays, setSuspendDays] = useState("7");
  const [dialogError, setDialogError] = useState("");
  const [toast, setToast] = useState<ToastState | null>(null);
  const router = useRouter();

  const isSelf = userId === currentAdminId;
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
    setSuspendDays("7");
    setPendingAction(action);
  };

  const showSuccess = (message: string) => {
    setPendingAction(null);
    setDialogError("");
    setToast({ message, variant: "success" });
    router.refresh();
  };

  const executeStatusUpdate = async (status: UserStatus, days?: number) => {
    setIsPending(true);
    setDialogError("");

    try {
      const res = await fetch(`/api/admin/users/${userId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, days }),
      });

      if (!res.ok) {
        const data = await res.json();
        setDialogError(data.message || "Failed to update status");
        return;
      }

      if (status === "active") {
        showSuccess(`${userName}'s account has been reactivated.`);
      } else if (status === "deactivated") {
        showSuccess(`${userName} has been deactivated.`);
      } else if (status === "suspended" && days) {
        showSuccess(`${userName} has been suspended for ${days} day${days === 1 ? "" : "s"}.`);
      }
    } catch {
      setDialogError("An error occurred. Please try again.");
    } finally {
      setIsPending(false);
    }
  };

  const handleConfirm = () => {
    if (!pendingAction) return;

    if (pendingAction === "activate") {
      executeStatusUpdate("active");
      return;
    }

    if (pendingAction === "deactivate") {
      executeStatusUpdate("deactivated");
      return;
    }

    const days = parseInt(suspendDays, 10);
    if (isNaN(days) || days <= 0) {
      setDialogError("Please enter a valid number of days.");
      return;
    }
    executeStatusUpdate("suspended", days);
  };

  const meta = pendingAction ? actionMeta[pendingAction] : null;

  return (
    <>
      <div className="flex items-center gap-2">
        {currentStatus !== "active" && (
          <button
            type="button"
            onClick={() => openDialog("activate")}
            disabled={isPending}
            className="text-[10px] font-bold uppercase tracking-wider text-green-600 hover:text-green-700 disabled:opacity-50"
          >
            Activate
          </button>
        )}
        {currentStatus === "active" && !isSelf && (
          <>
            <button
              type="button"
              onClick={() => openDialog("suspend")}
              disabled={isPending}
              className="text-[10px] font-bold uppercase tracking-wider text-amber-600 hover:text-amber-700 disabled:opacity-50"
            >
              Suspend
            </button>
            <button
              type="button"
              onClick={() => openDialog("deactivate")}
              disabled={isPending}
              className="text-[10px] font-bold uppercase tracking-wider text-red-600 hover:text-red-700 disabled:opacity-50"
            >
              Deactivate
            </button>
          </>
        )}
        {currentStatus === "suspended" && !isSelf && (
          <button
            type="button"
            onClick={() => openDialog("deactivate")}
            disabled={isPending}
            className="text-[10px] font-bold uppercase tracking-wider text-red-600 hover:text-red-700 disabled:opacity-50"
          >
            Deactivate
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
            <p className="mt-2 text-sm font-medium text-ink">{userName}</p>
            <p className="mt-1 text-sm text-ink-muted">{meta.description}</p>

            {pendingAction === "suspend" && (
              <label className="mt-4 block text-left">
                <span className="block text-sm font-medium text-ink">Duration (days)</span>
                <input
                  type="number"
                  min={1}
                  value={suspendDays}
                  onChange={(e) => setSuspendDays(e.target.value)}
                  disabled={isPending}
                  className="mt-1.5 w-full rounded-lg border border-line px-3 py-2 text-left text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </label>
            )}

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
