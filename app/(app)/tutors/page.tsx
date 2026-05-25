import Link from "next/link";
import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { serializeListing } from "@/lib/serialize";
import { ListingSearch } from "@/components/ListingSearch";
import { getSession } from "@/lib/auth";
import { ACTIVE_SESSION_STATUSES } from "@/lib/session-booking";
import { format } from "date-fns";
import { getInitials } from "@/lib/profile";
import { getBatchTutorsStats } from "@/lib/tutor-badges";

type PageProps = {
  searchParams: Promise<{ subject?: string; course?: string }>;
};

export default async function TutorsPage({ searchParams }: PageProps) {
  const { subject, course } = await searchParams;
  const session = await getSession();

  const listings = await prisma.tutor_listings.findMany({
    where: {
      status: "active",
      tutor: {
        tutor_profiles: {
          status: "approved",
        },
      },
      ...(subject ? { subject_name: { contains: subject } } : {}),
      ...(course
        ? {
            OR: [
              { course_code: { contains: course } },
              {
                tutor: {
                  tutor_profiles: { course: { contains: course } },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      tutor: {
        select: {
          id: true,
          full_name: true,
          tutor_profiles: true,
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  let studentActiveBookings: Set<number> = new Set();
  if (session?.role === "student") {
    const activeSessions = await prisma.tutoring_sessions.findMany({
      where: {
        student_id: session.id,
        status: { in: ACTIVE_SESSION_STATUSES },
      },
      select: { listing_id: true },
    });
    studentActiveBookings = new Set(activeSessions.map(s => s.listing_id));
  }

  const tutorIds = Array.from(new Set(listings.map((l) => l.tutor.id)));
  const tutorStatsMap = await getBatchTutorsStats(tutorIds);

  const categoryShortcuts = [
    { label: "💻 Computer Science", subject: "Computer" },
    { label: "📐 Mathematics", subject: "Math" },
    { label: "🧪 Science", subject: "Science" },
    { label: "🗣 Languages", subject: "English" },
  ];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Premium Hero Section */}
      <div className="relative overflow-hidden rounded-3xl border border-line bg-card/45 backdrop-blur-xl p-6 sm:p-8 lg:p-10 shadow-xl shadow-brand/5 transition-all duration-300">
        {/* Colorful Glow Backgrounds */}
        <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-brand/15 blur-3xl pointer-events-none animate-pulse-slow" />
        <div className="absolute -left-20 -bottom-20 w-64 h-64 rounded-full bg-brand/10 blur-3xl pointer-events-none animate-pulse-slow" style={{ animationDelay: "2s" }} />

        {/* Decorative Grid Mesh overlay */}
        <div 
          className="absolute inset-0 opacity-[0.2] dark:opacity-[0.35] pointer-events-none" 
          style={{
            backgroundImage: "radial-gradient(var(--line-strong) 1.5px, transparent 1.5px)",
            backgroundSize: "24px 24px"
          }}
        />

        <div className="relative max-w-2xl space-y-5 z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-light/40 bg-brand-soft/75 px-3 py-1.5 text-xs font-bold text-brand shadow-sm backdrop-blur-sm">
            <span className="flex h-2 w-2 rounded-full bg-brand animate-pulse"></span>
            Peer-to-Peer Learning Platform
          </div>

          <h1 className="display-title text-4xl sm:text-5xl lg:text-6xl font-black text-ink leading-[1.15] tracking-tight">
            Find Your Perfect <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-brand via-[#6de06c] to-emerald-500 bg-clip-text text-transparent">
              Peer Tutor
            </span>
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-ink-muted leading-relaxed max-w-xl">
            Excel in your classes by booking interactive sessions with approved student tutors at Bicol University. Search by course code or subject to get started.
          </p>
        </div>
      </div>

      {/* Modern Glassmorphic Search box */}
      <div className="card-surface p-6 shadow-md space-y-4">
        <h2 className="text-sm font-semibold text-ink uppercase tracking-wider">Search & Filters</h2>
        <Suspense fallback={null}>
          <ListingSearch />
        </Suspense>

        {/* Quick Category Shortcuts */}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <span className="text-xs font-semibold text-ink-muted mr-1">Quick Search:</span>
          {categoryShortcuts.map((cat) => (
            <Link
              key={cat.label}
              href={`/tutors?subject=${cat.subject}`}
              className="text-xs bg-brand-soft text-brand hover:bg-brand hover:text-white rounded-full px-3 py-1.5 font-medium border border-brand-light/40 transition-all hover:scale-105 hover:shadow-sm"
            >
              {cat.label}
            </Link>
          ))}
          {(subject || course) && (
            <Link
              href="/tutors"
              className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline pl-2 shrink-0"
            >
              Clear Filters ✕
            </Link>
          )}
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-line rounded-2xl bg-card shadow-sm space-y-4">
          <span className="text-5xl block">🔍</span>
          <h3 className="text-lg font-bold text-ink">No peer tutors found</h3>
          <p className="text-sm text-ink-muted max-w-md mx-auto px-4">
            We couldn&apos;t find any listing matching &ldquo;{subject || course}&rdquo;. Try another search term or browse all tutors.
          </p>
          <Link href="/tutors" className="btn-primary inline-block">
            Browse All Tutors
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {listings.map((listing) => {
            const data = serializeListing(listing);
            const profile = listing.tutor.tutor_profiles;
            const hasActiveBooking = studentActiveBookings.has(listing.id);
            const isFree = Number(data.rate_per_hour) === 0;
            const tutorStats = tutorStatsMap[listing.tutor.id] || { isTopTutor: false };

            return (
              <Link
                key={listing.id}
                href={`/tutors/${listing.id}`}
                className="group relative block card-surface p-6 hover:shadow-md hover:border-brand hover:-translate-y-1 duration-300"
              >
                {/* Header card area */}
                <div className="flex items-start gap-4">
                  {/* Tutor Avatar */}
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-sm font-extrabold text-white group-hover:scale-115 transition-transform duration-300 shadow-sm border border-brand-light">
                    {getInitials(listing.tutor.full_name)}
                  </div>
                  
                  {/* Subject Name & Booking status */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-ink leading-snug truncate group-hover:text-brand transition-colors">
                        {data.subject_name}
                      </h2>
                      {hasActiveBooking && (
                        <span className="shrink-0 inline-flex items-center rounded-full bg-brand/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand">
                          Booked
                        </span>
                      )}
                    </div>
                    {data.course_code && (
                      <p className="text-xs font-bold text-brand uppercase tracking-wider mt-0.5">
                        {data.course_code}
                      </p>
                    )}
                  </div>
                </div>

                {/* Description */}
                <p className="mt-3 text-sm text-ink-muted line-clamp-2 leading-relaxed">
                  {data.description || "No description provided."}
                </p>

                {/* Info row */}
                <div className="mt-4 pt-4 border-t border-line/40 space-y-2 text-xs text-ink-muted">
                  {data.available_days && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-ink/75">Days:</span>
                      {data.available_days.split(',').map((day, index) => (
                        <span key={index} className="rounded-full bg-brand-soft px-2 py-0.5 font-semibold text-brand">
                          {day.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                  {(data.start_time instanceof Date && data.end_time instanceof Date) && (
                    <p className="flex items-center gap-1">
                      <span className="font-semibold text-ink/75">Schedule:</span>
                      <span className="font-medium text-ink bg-line/20 rounded px-1.5 py-0.5">
                        {format(data.start_time, "hh:mm a")} - {format(data.end_time, "hh:mm a")}
                      </span>
                    </p>
                  )}
                </div>

                {/* Footer block */}
                <div className="mt-5 pt-4 border-t border-line/50 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink truncate flex items-center gap-2">
                      {listing.tutor.full_name}
                      {tutorStats.isTopTutor && (
                        <span className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 text-amber-500 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
                          ★ Top Tutor
                        </span>
                      )}
                    </p>
                    {profile?.course && (
                      <p className="text-[10px] text-ink-muted truncate font-medium mt-0.5">{profile.course}</p>
                    )}
                  </div>

                  {/* Dynamic Pricing Tag */}
                  <span className={`shrink-0 inline-flex items-center rounded-lg px-3 py-1 text-xs font-bold border transition-all ${
                    isFree 
                      ? "bg-emerald-100/80 text-emerald-800 border-emerald-200 group-hover:bg-emerald-500 group-hover:text-white"
                      : "bg-brand-soft text-brand border-brand-light/60 group-hover:bg-brand group-hover:text-white"
                  }`}>
                    {isFree ? "Free Session" : `₱${data.rate_per_hour}/hr`}
                  </span>
                </div>

                {/* Action Link Arrow on group hover */}
                <div className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-brand pointer-events-none">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="animate-bounce-horizontal">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
