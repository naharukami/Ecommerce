"use client";

import Link from "next/link";
import { useState, useMemo } from "react";
import { displayValue, getInitials } from "@/lib/profile";

type TutorListingSummary = {
  id: number;
  subject_name: string;
  course_code: string | null;
  rate_per_hour: number | null;
};

type TutorReviewSummary = {
  id: number;
  rating: number;
  comment: string | null;
  created_at: Date | string;
  student_name: string;
};

type TutorProfileViewProps = {
  tutor: {
    id: number;
    full_name: string;
    tutor_profiles: {
      bio: string | null;
      course: string | null;
      year_level: string | null;
      availability: string | null;
    } | null;
  };
  listings?: TutorListingSummary[];
  reviews?: TutorReviewSummary[];
  backHref?: string;
  backLabel?: string;
  isTopTutor?: boolean;
};

function ProfileDetail({
  label,
  value,
  multiline,
}: {
  label: string;
  value: string | null | undefined;
  multiline?: boolean;
}) {
  const text = displayValue(value);
  const isEmpty = text === "Not set";

  return (
    <div className="px-5 py-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">
        {label}
      </p>
      <div className="profile-field px-4 py-3">
        <p
          className={`text-sm leading-relaxed ${
            isEmpty ? "italic text-ink-muted" : "text-ink"
          } ${multiline ? "whitespace-pre-wrap" : ""}`}
        >
          {text}
        </p>
      </div>
    </div>
  );
}

export function TutorProfileView({
  tutor,
  listings = [],
  reviews = [],
  backHref = "/tutors",
  backLabel = "← Back to listings",
  isTopTutor = false,
}: TutorProfileViewProps) {
  const profile = tutor.tutor_profiles;

  // Filter and Sort states
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");
  const [filterStar, setFilterStar] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Statistics calculated from all reviews
  const reviewCount = reviews.length;
  const averageRating = reviewCount > 0
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount).toFixed(1)
    : null;

  // Calculate breakdown distribution
  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const rounded = Math.round(r.rating);
      if (counts[rounded] !== undefined) {
        counts[rounded]++;
      }
    });
    return counts;
  }, [reviews]);

  // Handle Filtering & Sorting of reviews
  const filteredAndSortedReviews = useMemo(() => {
    let result = [...reviews];

    // 1. Filter by star rating
    if (filterStar !== null) {
      result = result.filter((r) => Math.round(r.rating) === filterStar);
    }

    // 2. Filter by text search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (r) =>
          r.student_name.toLowerCase().includes(query) ||
          (r.comment && r.comment.toLowerCase().includes(query))
      );
    }

    // 3. Sort reviews
    result.sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();

      if (sortBy === "newest") {
        return dateB - dateA;
      }
      if (sortBy === "oldest") {
        return dateA - dateB;
      }
      if (sortBy === "highest") {
        if (b.rating !== a.rating) {
          return b.rating - a.rating;
        }
        return dateB - dateA; // Secondary sort: newest first
      }
      if (sortBy === "lowest") {
        if (a.rating !== b.rating) {
          return a.rating - b.rating;
        }
        return dateB - dateA; // Secondary sort: newest first
      }
      return 0;
    });

    return result;
  }, [reviews, filterStar, searchQuery, sortBy]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {backHref && (
        <Link href={backHref} className="text-sm text-brand hover:underline">
          {backLabel}
        </Link>
      )}

      <section className="card-surface flex items-center gap-4 p-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-brand text-xl font-bold text-white">
          {getInitials(tutor.full_name)}
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="display-title text-3xl font-bold">{tutor.full_name}</h1>
            {isTopTutor && (
              <span className="inline-flex items-center gap-1 bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full text-white shadow-md animate-pulse">
                ★ Top Tutor
              </span>
            )}
            {averageRating && (
              <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-500 bg-amber-50 rounded-full px-2.5 py-0.5 border border-amber-200">
                ⭐ {averageRating} ({reviewCount})
              </span>
            )}
          </div>
          <p className="text-ink-muted">Tutor at Bicol University</p>
          <span className="badge-brand mt-1 inline-block">Tutor</span>
        </div>
      </section>

      <section className="card-surface overflow-hidden">
        <div className="profile-card-header px-5 py-3">
          <h2 className="text-sm font-semibold text-ink">Tutoring details</h2>
        </div>
        <div className="divide-y divide-line">
          <ProfileDetail label="Course / program" value={profile?.course} />
          <ProfileDetail label="Year level" value={profile?.year_level} />
          <ProfileDetail label="Availability" value={profile?.availability} />
          <ProfileDetail label="Bio" value={profile?.bio} multiline />
        </div>
      </section>

      {listings.length > 0 && (
        <section className="space-y-3">
          <h2 className="px-1 font-semibold text-lg">Active listings</h2>
          <div className="space-y-3">
            {listings.map((listing) => (
              <Link
                key={listing.id}
                href={`/tutors/${listing.id}`}
                className="block card-surface p-4 transition-colors hover:border-brand"
              >
                <p className="font-medium">{listing.subject_name}</p>
                {listing.course_code && (
                  <p className="mt-1 text-sm text-brand">{listing.course_code}</p>
                )}
                {listing.rate_per_hour != null && (
                  <p className="mt-2 text-sm text-ink-muted">
                    {Number(listing.rate_per_hour) === 0 ? "Free" : `₱${listing.rate_per_hour} per hour`}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Reviews & Feedback Section */}
      <section className="card-surface p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="display-title text-2xl font-bold text-ink">Reviews & Feedback</h2>
            <p className="text-sm text-ink-muted mt-1">
              {reviewCount === 0 
                ? "No reviews yet." 
                : `${reviewCount} ${reviewCount === 1 ? "review" : "reviews"} received`}
            </p>
          </div>
          {averageRating && (
            <div className="flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-2 border border-brand-light">
              <span className="text-xl">⭐</span>
              <span className="text-xl font-bold text-brand">{averageRating}</span>
              <span className="text-sm text-ink-muted">out of 5</span>
            </div>
          )}
        </div>

        {reviews.length > 0 && (
          <>
            {/* Visual Breakdown Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-brand-soft/30 rounded-xl p-5 border border-brand-soft">
              {/* Average display block */}
              <div className="md:col-span-4 flex flex-col items-center justify-center text-center p-3 border-r-0 md:border-r border-line/60">
                <p className="text-5xl font-extrabold text-ink tracking-tight">{averageRating}</p>
                <div className="flex items-center gap-0.5 mt-2">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const avg = Number(averageRating || 0);
                    const filled = star <= Math.round(avg);
                    return (
                      <svg
                        key={star}
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill={filled ? "#F59E0B" : "none"}
                        stroke={filled ? "#D97706" : "currentColor"}
                        strokeWidth="2"
                        className="text-amber-500"
                      >
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    );
                  })}
                </div>
                <p className="text-xs text-ink-muted mt-2 font-medium">Tutor Overall Rating</p>
              </div>

              {/* Progress bars breakdown chart */}
              <div className="md:col-span-8 space-y-2">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const count = starCounts[stars] || 0;
                  const percent = reviewCount > 0 ? (count / reviewCount) * 100 : 0;
                  const isSelected = filterStar === stars;
                  
                  return (
                    <button
                      key={stars}
                      onClick={() => setFilterStar(isSelected ? null : stars)}
                      className={`w-full flex items-center gap-3 text-left p-1 rounded-md transition-all hover:bg-brand-light/40 group ${
                        isSelected ? "bg-brand-light/60 font-semibold ring-1 ring-brand/20" : ""
                      }`}
                      title={`Click to filter by ${stars} stars`}
                    >
                      <span className="w-12 text-xs text-ink font-medium shrink-0 flex items-center gap-1">
                        {stars} ⭐
                      </span>
                      <div className="flex-1 h-2.5 bg-line/40 rounded-full overflow-hidden relative">
                        <div
                          className="h-full bg-amber-500 rounded-full transition-all duration-500 group-hover:bg-amber-600"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-xs text-ink-muted shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Control Bar (Filters and Search) */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-card p-1">
              {/* Search Field */}
              <div className="relative w-full sm:max-w-xs">
                <input
                  type="text"
                  placeholder="Search reviews..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field pl-9 pr-8"
                />
                <div className="absolute left-3 top-3.5 flex items-center pointer-events-none text-ink-muted/50">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </div>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-3 text-ink-muted/50 hover:text-ink hover:bg-line/40 rounded-full p-0.5 transition-colors"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                )}
              </div>

              <div className="flex w-full sm:w-auto items-center gap-3">
                {/* Star Filter Dropdown */}
                <div className="flex-1 sm:flex-initial">
                  <select
                    value={filterStar ?? ""}
                    onChange={(e) => setFilterStar(e.target.value ? Number(e.target.value) : null)}
                    className="input-field py-2 pr-8 text-xs font-semibold"
                  >
                    <option value="">All Ratings</option>
                    <option value="5">5 Stars</option>
                    <option value="4">4 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="2">2 Stars</option>
                    <option value="1">1 Star</option>
                  </select>
                </div>

                {/* Sort Selector */}
                <div className="flex-1 sm:flex-initial">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "newest" | "oldest" | "highest" | "lowest")}
                    className="input-field py-2 pr-8 text-xs font-semibold"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="highest">Highest rating</option>
                    <option value="lowest">Lowest rating</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Active Badges Panel */}
            {(filterStar !== null || searchQuery.trim() !== "") && (
              <div className="flex flex-wrap gap-2 items-center bg-brand-soft/20 px-3 py-2.5 rounded-lg border border-line/40">
                <span className="text-xs text-ink-muted font-medium mr-1">Active filters:</span>
                {filterStar !== null && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold bg-brand text-white rounded-full px-2.5 py-1 shadow-sm">
                    ⭐ {filterStar} Stars
                    <button
                      onClick={() => setFilterStar(null)}
                      className="hover:bg-brand-hover rounded-full p-0.5 ml-1 transition-colors"
                      title="Remove star filter"
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                    </button>
                  </span>
                )}
                {searchQuery.trim() !== "" && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold bg-brand text-white rounded-full px-2.5 py-1 shadow-sm max-w-xs truncate">
                    🔍 &ldquo;{searchQuery}&rdquo;
                    <button
                      onClick={() => setSearchQuery("")}
                      className="hover:bg-brand-hover rounded-full p-0.5 ml-1 transition-colors shrink-0"
                      title="Clear search"
                    >
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                    </button>
                  </span>
                )}
                <button
                  onClick={() => {
                    setFilterStar(null);
                    setSearchQuery("");
                  }}
                  className="text-xs font-bold text-brand hover:text-brand-hover hover:underline ml-auto pl-2"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Reviews List */}
            {filteredAndSortedReviews.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-line rounded-2xl bg-page/10 space-y-3">
                <div className="text-4xl">🔍</div>
                <h3 className="font-bold text-ink text-base">No reviews match your filters</h3>
                <p className="text-sm text-ink-muted max-w-sm mx-auto px-4">
                  Try adjusting or clearing your search term and star filters to view tutor reviews.
                </p>
                <button
                  onClick={() => {
                    setFilterStar(null);
                    setSearchQuery("");
                  }}
                  className="btn-ghost text-xs py-1.5 px-3 mt-1 shadow-sm hover:border-brand-hover"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <div className="divide-y divide-line border-t border-line/60">
                {filteredAndSortedReviews.map((rev) => (
                  <div key={rev.id} className="py-5 space-y-2.5 transition-colors hover:bg-brand-soft/10 px-1 rounded-md">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-sm text-ink">{rev.student_name}</p>
                          <span className="text-[10px] text-brand-800 bg-brand-light font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                            Verified Booking
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5 mt-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <svg
                              key={star}
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill={star <= rev.rating ? "#F59E0B" : "none"}
                              stroke={star <= rev.rating ? "#D97706" : "currentColor"}
                              strokeWidth="2"
                              className="text-amber-500"
                            >
                              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                            </svg>
                          ))}
                        </div>
                      </div>
                      <span className="text-xs text-ink-muted font-medium bg-line/30 rounded-md px-2 py-0.5">
                        {new Date(rev.created_at).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    {rev.comment && (
                      <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-wrap pl-3.5 border-l-3 border-brand-light py-0.5">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {reviews.length === 0 && (
          <div className="text-center py-8 bg-page/20 rounded-2xl border border-dashed border-line">
            <span className="text-3xl block mb-2">⭐</span>
            <p className="text-sm text-ink-muted italic">No reviews or ratings yet for this tutor.</p>
          </div>
        )}
      </section>
    </div>
  );
}
