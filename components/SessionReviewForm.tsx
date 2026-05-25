"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  sessionId: number;
};

export function SessionReviewForm({ sessionId }: Props) {
  const router = useRouter();
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          rating,
          comment,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage(data.message || "Failed to submit review.");
      } else {
        setIsSuccess(true);
        setMessage("Thank you! Your review has been submitted.");
        router.refresh();
      }
    } catch {
      setMessage("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel-surface p-5 space-y-4 shadow-sm border border-line">
      <h2 className="display-title text-xl font-bold">Leave a Review</h2>
      <p className="text-sm text-ink-muted">
        Please rate your completed tutoring session and share your feedback.
      </p>

      {isSuccess ? (
        <p className="text-sm font-semibold text-brand">{message}</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <span className="block text-sm font-medium text-ink">Rating</span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating ?? rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    className="p-1 focus:outline-none transition-transform hover:scale-110"
                    aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                  >
                    <svg
                      width="30"
                      height="30"
                      viewBox="0 0 24 24"
                      fill={active ? "#F59E0B" : "none"}
                      stroke={active ? "#D97706" : "currentColor"}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-colors duration-150"
                    >
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </button>
                );
              })}
              <span className="text-sm font-semibold text-ink-muted ml-2">
                {rating} / 5
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="comment" className="block text-sm font-medium text-ink">
              Review details (optional)
            </label>
            <textarea
              id="comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="input-field"
              placeholder="How was your session? What did the tutor help you with?"
              disabled={loading}
            />
          </div>

          {message && <p className="text-sm text-red-500 font-medium">{message}</p>}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full sm:w-auto"
          >
            {loading ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      )}
    </section>
  );
}
