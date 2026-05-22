"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

type SearchMode = "subject" | "course";

function getInitialMode(searchParams: URLSearchParams): SearchMode {
  return searchParams.get("course") ? "course" : "subject";
}

export function ListingSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<SearchMode>(() => getInitialMode(searchParams));
  const [subject, setSubject] = useState(searchParams.get("subject") ?? "");
  const [course, setCourse] = useState(searchParams.get("course") ?? "");

  const switchMode = (next: SearchMode) => {
    setMode(next);
    if (next === "subject") {
      setCourse("");
    } else {
      setSubject("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();

    if (mode === "subject") {
      const value = subject.trim();
      if (value) params.set("subject", value);
    } else {
      const value = course.trim();
      if (value) params.set("course", value);
    }

    const query = params.toString();
    router.push(query ? `/tutors?${query}` : "/tutors");
  };

  return (
    <form onSubmit={handleSubmit} className="card-surface space-y-4 p-4">
      <div
        className="flex flex-wrap gap-2"
        role="tablist"
        aria-label="Search by subject or course code"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "subject"}
          onClick={() => switchMode("subject")}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
            mode === "subject"
              ? "bg-brand text-white"
              : "bg-card text-ink-muted ring-1 ring-inset ring-line hover:text-ink"
          }`}
        >
          Subject
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "course"}
          onClick={() => switchMode("course")}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
            mode === "course"
              ? "bg-brand text-white"
              : "bg-card text-ink-muted ring-1 ring-inset ring-line hover:text-ink"
          }`}
        >
          Course code
        </button>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          {mode === "subject" ? (
            <>
              <label htmlFor="subject" className="section-label mb-1 block">
                Subject
              </label>
              <input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Calculus"
                className="input-field"
              />
            </>
          ) : (
            <>
              <label htmlFor="course" className="section-label mb-1 block">
                Course code
              </label>
              <input
                id="course"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                placeholder="e.g. MATH 101"
                className="input-field"
              />
            </>
          )}
        </div>
        <button type="submit" className="btn-primary w-full sm:w-auto sm:min-w-[7rem]">
          Search
        </button>
      </div>
    </form>
  );
}
