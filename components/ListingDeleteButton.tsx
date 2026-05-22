"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useState } from "react";

type ListingDeleteButtonProps = {
  listingId: number;
  listingName: string;
  bookingCount?: number;
};

export function ListingDeleteButton({
  listingId,
  listingName,
  bookingCount = 0,
}: ListingDeleteButtonProps) {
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

  const handleConfirmDelete = async () => {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`/api/listings/${listingId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to delete listing");
        return;
      }

      setModalOpen(false);
      router.push("/tutor/dashboard");
      router.refresh();
    } catch {
      setMessage("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          disabled={loading}
          className="btn-ghost w-fit border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          Delete listing
        </button>
        {message && !modalOpen && (
          <p className="text-sm text-red-600">{message}</p>
        )}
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
              Delete this listing?
            </h3>
            <p className="mt-2 text-sm text-ink-muted">
              <span className="font-medium text-ink">{listingName}</span> will be
              permanently removed and will no longer appear in Find Tutors.
            </p>
            {bookingCount > 0 && (
              <p className="mt-3 text-sm text-red-700">
                This listing has {bookingCount}{" "}
                {bookingCount === 1 ? "booking" : "bookings"}. Deleting it will
                also remove those session records.
              </p>
            )}
            {message && (
              <p className="mt-3 text-sm text-red-600">{message}</p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeModal}
                disabled={loading}
                className="btn-ghost disabled:opacity-50"
              >
                Keep listing
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={loading}
                className="inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? "Deleting…" : "Yes, delete listing"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
