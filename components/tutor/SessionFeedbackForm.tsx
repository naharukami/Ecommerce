"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SessionStatus } from "@prisma/client";

type SessionFeedbackFormProps = {
  sessionId: number;
  initialFeedbackText: string | null;
  initialFeedbackImageUrl: string | null;
  sessionStatus: SessionStatus;
  studentFullName: string;
};

export function SessionFeedbackForm({
  sessionId,
  initialFeedbackText,
  initialFeedbackImageUrl,
  sessionStatus,
  studentFullName,
}: SessionFeedbackFormProps) {
  const router = useRouter();
  const [feedbackText, setFeedbackText] = useState(initialFeedbackText ?? "");
  const [feedbackImageUrl, setFeedbackImageUrl] = useState(initialFeedbackImageUrl ?? "");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Disable feedback submission if session is not approved or completed
  const canSubmitFeedback =
    sessionStatus === SessionStatus.approved || sessionStatus === SessionStatus.completed;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(`/api/sessions/${sessionId}/feedback`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedback_text: feedbackText,
          feedback_image_url: feedbackImageUrl,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage("Feedback submitted successfully!");
        router.refresh(); // Revalidate data on the page
      } else {
        setMessage(data.message || "Failed to submit feedback.");
      }
    } catch (error) {
      console.error("Feedback submission error:", error);
      setMessage("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="panel-surface p-5 space-y-4">
      <h2 className="display-title text-xl">Feedback for {studentFullName}</h2>
      {!canSubmitFeedback && (
        <p className="text-sm text-ink-muted">
          Feedback can only be provided for approved or completed sessions.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="feedbackText" className="block text-sm font-medium mb-1">
            Feedback text
          </label>
          <textarea
            id="feedbackText"
            rows={4}
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            className="input-field"
            disabled={!canSubmitFeedback || loading}
            placeholder="Provide feedback for the student..."
          />
        </div>
        <div>
          <label htmlFor="feedbackImageUrl" className="block text-sm font-medium mb-1">
            Feedback image URL (optional)
          </label>
          <input
            id="feedbackImageUrl"
            type="text"
            value={feedbackImageUrl}
            onChange={(e) => setFeedbackImageUrl(e.target.value)}
            className="input-field"
            disabled={!canSubmitFeedback || loading}
            placeholder="e.g., https://example.com/image.jpg"
          />
          <p className="mt-1 text-xs text-ink-muted">
            Upload images to an external service and paste the URL here.
          </p>
          {feedbackImageUrl && (
            <div className="mt-2">
              <img src={feedbackImageUrl} alt="Feedback image preview" className="max-w-xs h-auto rounded-md" />
            </div>
          )}
        </div>

        {message && (
          <p
            className={`text-sm ${
              message.includes("successfully") ? "text-brand" : "text-red-500"
            }`}
          >
            {message}
          </p>
        )}

        <button
          type="submit"
          className="btn-primary"
          disabled={!canSubmitFeedback || loading}
        >
          {loading ? "Submitting..." : "Submit Feedback"}
        </button>
      </form>
    </section>
  );
}
