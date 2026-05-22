import Link from "next/link";
import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { serializeListing } from "@/lib/serialize";
import { ListingSearch } from "@/components/ListingSearch";
import { getSession } from "@/lib/auth";
import { ACTIVE_SESSION_STATUSES } from "@/lib/session-booking";
import { format } from "date-fns";

type PageProps = {
  searchParams: Promise<{ subject?: string; course?: string }>;
};

export default async function TutorsPage({ searchParams }: PageProps) {
  const { subject, course } = await searchParams;
  const session = await getSession();

  const listings = await prisma.tutor_listings.findMany({
    where: {
      status: "active",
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="display-title text-3xl">Find a Tutor</h1>
        <p className="mt-2 text-ink-muted">
          Browse peer tutors by subject or course at Bicol University.
        </p>
      </div>

      <Suspense fallback={null}>
        <ListingSearch />
      </Suspense>

      {listings.length === 0 ? (
        <p className="text-center text-ink-muted py-12">
          No tutors found. Try a different search.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {listings.map((listing) => {
            const data = serializeListing(listing);
            const profile = listing.tutor.tutor_profiles;
            const hasActiveBooking = studentActiveBookings.has(listing.id);

            return (
              <Link
                key={listing.id}
                href={`/tutors/${listing.id}`}
                className="block card-surface p-5 hover:border-brand transition-colors"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">{data.subject_name}</h2>
                  {hasActiveBooking && (
                    <span className="ml-2 inline-flex items-center rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
                      Booked
                    </span>
                  )}
                </div>
                {data.course_code && (
                  <p className="text-sm text-brand mt-1">{data.course_code}</p>
                )}
                <p className="mt-2 text-sm text-ink-muted line-clamp-2">
                  {data.description || "No description provided."}
                </p>
                {data.available_days && (
                  <div className="flex flex-wrap gap-1 mt-2 text-ink-muted">
                    <span className="text-sm">Available:</span>
                    {data.available_days.split(',').map((day, index) => (
                      <span key={index} className="rounded-full bg-brand-light px-2 py-0.5 text-xs font-medium text-brand-800">
                        {day.trim()}
                      </span>
                    ))}
                  </div>
                )}
                {(data.start_time instanceof Date && data.end_time instanceof Date) && (
                  <p className="text-sm text-ink mt-1">
                    Time: <span className="font-medium">{format(data.start_time, "hh:mm a")} - {format(data.end_time, "hh:mm a")}</span>
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="font-medium">{listing.tutor.full_name}</span>
                  {data.rate_per_hour != null && (
                    <span className="text-ink-muted">
                      ₱{data.rate_per_hour}/hr
                    </span>
                  )}
                </div>
                {profile?.course && (
                  <p className="mt-1 text-xs text-ink-muted">{profile.course}</p>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
