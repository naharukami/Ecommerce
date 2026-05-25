"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useState } from "react";

type SessionCancelButtonProps = {
  sessionId: number;
  redirectTo?: string;
  fullWidth?: boolean;
};

export function SessionCancelButton({
  sessionId,
  redirectTo,
  fullWidth = false,
}: SessionCancelButtonProps) {
  const router = useRouter();
  const titleId = useId();
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const closeModal = useCallback(() => {
    if (!loading) setModalOpen(false);
  }, [loading]);

  useEffect(() => {
    if (!modalOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen, closeModal]);

  const handleConfirmCancel = async () => {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to cancel session");
        return;
      }

      setModalOpen(false);

      if (redirectTo) {
        router.push(redirectTo);
      }
      router.refresh();
    } catch {
      setMessage("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div
        className={
          fullWidth
            ? "flex w-full flex-col gap-2"
            : "flex flex-col items-end gap-2"
        }
      >
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          disabled={loading}
          className={`btn-ghost border-red-200 dark:border-red-950/50 text-red-700 dark:text-red-400 dark:ring-red-950/40 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50 ${
            fullWidth ? "w-full" : ""
          }`}
        >
          Cancel booking
        </button>
        {message && <p className="text-sm text-red-600">{message}</p>}
      </div>

      {modalOpen && (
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
            onClick={closeModal}
            disabled={loading}
          />
          <div className="card-surface relative z-10 w-full max-w-md p-6 shadow-lg">
            <h3 id={titleId} className="display-title text-xl">
              Cancel this booking?
            </h3>
            <p className="mt-2 text-sm text-ink-muted">
              Your tutoring session request will be marked as cancelled. You can
              book this listing again later if you change your mind.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={loading}
                className="btn-ghost disabled:opacity-50"
              >
                Keep booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={loading}
                className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? "Cancelling…" : "Yes, cancel booking"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
