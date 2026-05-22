"use client";

import { useEffect, useState } from "react";

type SessionProofProps = {
  sessionId: number;
  readOnly?: boolean;
  initialNotes?: string | null;
  initialImage?: string | null;
};

const compressImage = (base64Str: string, maxWidth = 1200, maxHeight = 1200): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(base64Str);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL("image/jpeg", 0.75);
      resolve(compressed);
    };
    img.onerror = () => {
      resolve(base64Str);
    };
  });
};

export function SessionProof({
  sessionId,
  readOnly = false,
  initialNotes = "",
  initialImage = null,
}: SessionProofProps) {
  const [notes, setNotes] = useState(initialNotes || "");
  const [image, setImage] = useState<string | null>(initialImage || null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  // Sync state if initial props change
  useEffect(() => {
    setTimeout(() => {
      if (initialNotes !== undefined) setNotes(initialNotes || "");
      if (initialImage !== undefined) setImage(initialImage || null);
    }, 0);
  }, [initialNotes, initialImage]);

  // Load from API on mount as fallback if not provided by server
  useEffect(() => {
    if (!initialNotes && !initialImage) {
      const fetchProof = async () => {
        try {
          const res = await fetch(`/api/sessions/${sessionId}/proof`);
          if (res.ok) {
            const data = await res.json();
            if (data.proof_notes) setNotes(data.proof_notes);
            if (data.proof_image) setImage(data.proof_image);
          }
        } catch (e) {
          console.error("Failed to fetch session proof from API", e);
        }
      };
      fetchProof();
    }
  }, [sessionId, initialNotes, initialImage]);

  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      if (e.target?.result) {
        const rawBase64 = e.target.result as string;
        try {
          const compressedBase64 = await compressImage(rawBase64);
          setImage(compressedBase64);
          setSaved(false); // Reset saved indicator when changes occur
        } catch (err) {
          console.error("Image compression error:", err);
          setImage(rawBase64); // Fallback to raw base64
          setSaved(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleImageFile(e.target.files[0]);
    }
  };

  const handleRemoveImage = () => {
    setImage(null);
    setSaved(false);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/proof`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          proof_image: image,
          proof_notes: notes,
        }),
      });

      if (res.ok) {
        setSaved(true);
        // Reset the saved checkmark after 3 seconds
        setTimeout(() => {
          setSaved(false);
        }, 3000);
      } else {
        const errorData = await res.json();
        const detail = errorData.error ? `\nDetails: ${errorData.error}` : "";
        alert(`${errorData.message || "Failed to save session proof."}${detail}`);
      }
    } catch (e) {
      console.error("Error saving session proof:", e);
      alert("An unexpected error occurred while saving.");
    } finally {
      setLoading(false);
    }
  };

  // Read-only view for students
  if (readOnly) {
    const hasData = notes || image;

    return (
      <section className="card-surface p-6 space-y-6">
        <div>
          <h3 className="font-semibold text-lg text-ink">Session Proceedings & Proof</h3>
          <p className="text-sm text-ink-muted mt-1">
            View the summary notes and visual proof uploaded by your tutor for this session.
          </p>
        </div>

        {!hasData ? (
          <div className="flex flex-col items-center justify-center p-8 text-center rounded-xl bg-brand-soft/10 border border-dashed border-line-strong">
            <div className="h-12 w-12 rounded-full bg-brand-light flex items-center justify-center text-brand mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-clipboard-x">
                <rect width="8" height="4" x="8" y="2" rx="1" ry="1"/>
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                <path d="m15 11-6 6"/><path d="m9 11 6 6"/>
              </svg>
            </div>
            <p className="text-sm font-semibold text-ink">No proof uploaded yet</p>
            <p className="text-xs text-ink-muted mt-1">Your tutor has not uploaded the proceedings or visual proof for this session yet.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {image && (
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2">
                  Visual Proof / Screenshot
                </span>
                <div className="rounded-xl border border-line overflow-hidden bg-brand-soft/20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image}
                    alt="Session Proof"
                    className="w-full max-h-[360px] object-contain block mx-auto py-2 bg-neutral-900/5"
                  />
                </div>
              </div>
            )}

            {notes && (
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2">
                  Session Proceedings / Summary Notes
                </span>
                <div className="bg-brand-soft/20 rounded-xl p-4 border border-line text-sm text-ink whitespace-pre-wrap leading-relaxed">
                  {notes}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    );
  }

  // Edit/upload view for tutors
  return (
    <section className="card-surface p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-lg text-ink">Session Proceedings & Proof</h3>
          <p className="text-sm text-ink-muted mt-1">
            Provide summary notes and upload visual proof (screenshot, photos) of this completed tutoring session.
          </p>
        </div>
        {image || notes ? (
          <span className="badge-brand text-xs font-semibold px-2.5 py-1 flex items-center gap-1.5 animate-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-brand"></span>
            Draft modified
          </span>
        ) : null}
      </div>

      <div className="space-y-4">
        {/* Drag and Drop Zone */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-ink-muted mb-2">
            Visual Proof / Screenshot
          </label>
          
          {image ? (
            <div className="relative rounded-xl border border-line overflow-hidden bg-brand-soft/20 group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt="Session Proof Preview"
                className="w-full max-h-[320px] object-contain block mx-auto py-2 bg-neutral-900/5"
              />
              <div className="absolute inset-0 bg-ink/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-md flex items-center gap-1"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                  </svg>
                  Remove Proof
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-8 text-center flex flex-col items-center justify-center transition-all ${
                isDragging
                  ? "border-brand bg-brand-soft/40 scale-[0.99] ring-2 ring-brand/20"
                  : "border-line-strong hover:border-brand bg-brand-soft/10 hover:bg-brand-soft/20"
              }`}
            >
              <input
                type="file"
                id="session-proof-file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
              <label
                htmlFor="session-proof-file"
                className="cursor-pointer flex flex-col items-center gap-3"
              >
                <div className="h-12 w-12 rounded-full bg-brand-light flex items-center justify-center text-brand shadow-sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-image-up">
                    <path d="M10.3 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10l-3.1-3.1a2 2 0 0 0-2.814.014L13 16"/>
                    <path d="m14 19.5 3-3 3 3"/><path d="M17 21v-4.5"/>
                    <circle cx="9" cy="9" r="2"/>
                  </svg>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-ink">
                    <span className="text-brand hover:underline">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-ink-muted">PNG, JPG, or GIF up to 5MB</p>
                </div>
              </label>
            </div>
          )}
        </div>

        {/* Notes Textarea */}
        <div className="space-y-1.5">
          <label
            htmlFor="session-proceedings-notes"
            className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Session Proceedings / Summary Notes
          </label>
          <textarea
            id="session-proceedings-notes"
            rows={4}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              setSaved(false);
            }}
            placeholder="Summarize what was covered in this session, action items, or feedback..."
            className="input-field min-h-[100px] resize-y"
          />
        </div>

        {/* Action Button & Status Info */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-2">
            {saved && (
              <span className="text-sm font-medium text-brand flex items-center gap-1.5 animate-bounce">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-check-circle">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>
                </svg>
                Saved successfully!
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || (!notes && !image)}
            className="btn-primary min-w-[140px] px-5 py-2.5 flex items-center justify-center gap-2 shadow-sm font-medium"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Saving...
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                  <polyline points="17 21 17 13 7 13 7 21"/>
                  <polyline points="7 3 7 8 15 8"/>
                </svg>
                Save Proof
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
