"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  getMinBookingDate,
  isSessionBeforeMinBookingDay,
} from "@/lib/session-datetime";
import { format } from "date-fns";

type ListingDetails = {
  available_days: string;
  start_time: string; // Stored as 'HH:mm' string
  end_time: string; // Stored as 'HH:mm' string
};

export function SessionRequestForm({ listingId }: { listingId: number }) {
  const router = useRouter();
  const [sessionDate, setSessionDate] = useState("");
  const [sessionTime, setSessionTime] = useState("09:00"); // Default to a common start time
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [listingDetails, setListingDetails] = useState<ListingDetails | null>(null);
  const [bookedDates, setBookedDates] = useState<string[]>([]); // Array of YYYY-MM-DD strings

  const minDate = getMinBookingDate(); // YYYY-MM-DD

  const [selectedDayOfWeek, setSelectedDayOfWeek] = useState<string | null>(null);



  useEffect(() => {
    async function fetchData() {
      setIsDataLoading(true);
      try {
        const [listingRes, bookedSessionsRes] = await Promise.all([
          fetch(`/api/listings/${listingId}`),
          fetch(`/api/listings/${listingId}/booked-sessions`),
        ]);

        if (!listingRes.ok) {
          throw new Error("Failed to fetch listing details");
        }
        const listingData = await listingRes.json();
        const availableDaysFromListing = listingData.listing.available_days.split(',');

        // Ensure start_time and end_time are Date objects before formatting
        const startTimeDate = new Date(listingData.listing.start_time);
        const endTimeDate = new Date(listingData.listing.end_time);

        setListingDetails({
          available_days: listingData.listing.available_days,
          start_time: format(startTimeDate, "HH:mm"), // Format to HH:mm string
          end_time: format(endTimeDate, "HH:mm"),   // Format to HH:mm string
        });
        setSessionTime(format(startTimeDate, "HH:mm")); // Default to tutor's start time (HH:mm)

        if (!bookedSessionsRes.ok) {
          throw new Error("Failed to fetch booked sessions");
        }
        const bookedSessionsData = await bookedSessionsRes.json();
        setBookedDates(bookedSessionsData.bookedDates);
        
        // --- Logic moved here ---
        let initialSelectedDay: string | null = null;
        let initialSessionDate: string | null = null;

        const getNextAvailableDate = (day: string) => {
          let nextDate = new Date();
          if (isSessionBeforeMinBookingDay(format(nextDate, 'yyyy-MM-dd'))) {
              nextDate = new Date(minDate);
          }
          const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
          const targetDayIndex = days.indexOf(day);
          if (targetDayIndex === -1) return null;

          for (let i = 0; i < 35; i++) {
            const currentDate = new Date(nextDate);
            currentDate.setDate(nextDate.getDate() + i);
            const currentDayIndex = currentDate.getDay();
            if (currentDayIndex === targetDayIndex) {
              const dateStr = format(currentDate, 'yyyy-MM-dd');
              if (!bookedSessionsData.bookedDates.includes(dateStr) && !isSessionBeforeMinBookingDay(dateStr)) {
                return dateStr;
              }
            }
          }
          return null;
        };

        for (const day of availableDaysFromListing) {
          const nextAvailableDate = getNextAvailableDate(day);
          if (nextAvailableDate) {
            initialSelectedDay = day;
            initialSessionDate = nextAvailableDate;
            break;
          }
        }

        if (initialSelectedDay && initialSessionDate) {
          setSelectedDayOfWeek(initialSelectedDay);
          setSessionDate(initialSessionDate);
        } else {
            setMessage("No available booking dates in the near future.");
            setSelectedDayOfWeek(null);
            setSessionDate("");
        }
        // --- End of moved logic ---


      } catch (error) {
        console.error("Error fetching data:", error);
        setMessage(error instanceof Error ? error.message : "Failed to load booking data.");
      } finally {
        setIsDataLoading(false);
      }
    }

    fetchData();
  }, [listingId, minDate]); // minDate is a constant, so it's safe here

  // This useEffect now depends on selectedDayOfWeek and bookedDates
  useEffect(() => {
    if (selectedDayOfWeek && listingDetails) {
      // Re-calculate sessionDate if selectedDayOfWeek or bookedDates change
      // The getNextAvailableDateForDay needs to be aware of the latest bookedDates
      const getNextAvailableDate = (day: string) => {
        let nextDate = new Date();
        if (isSessionBeforeMinBookingDay(format(nextDate, 'yyyy-MM-dd'))) {
            nextDate = new Date(minDate);
        }
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const targetDayIndex = days.indexOf(day);
        if (targetDayIndex === -1) return null;

        for (let i = 0; i < 35; i++) {
          const currentDate = new Date(nextDate);
          currentDate.setDate(nextDate.getDate() + i);
          const currentDayIndex = currentDate.getDay();
          if (currentDayIndex === targetDayIndex) {
            const dateStr = format(currentDate, 'yyyy-MM-dd');
            if (!bookedDates.includes(dateStr) && !isSessionBeforeMinBookingDay(dateStr)) {
              return dateStr;
            }
          }
        }
        return null;
      };

      const newSessionDate = getNextAvailableDate(selectedDayOfWeek);
      setTimeout(() => {
        if (newSessionDate) {
          setSessionDate(newSessionDate);
        } else {
          setMessage(`No available booking slots found for ${selectedDayOfWeek}. Please choose another day.`);
          setSessionDate(""); // Clear session date if no slot is found
        }
      }, 0);
    }
  }, [selectedDayOfWeek, bookedDates, listingDetails, minDate]); // Added bookedDates and listingDetails to dependencies

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    if (!listingDetails || !selectedDayOfWeek || !sessionDate) {
      setMessage("Please select an available day and time.");
      return;
    }

    if (bookedDates.includes(sessionDate)) {
        setMessage(`This date (${sessionDate}) is already booked.`);
        return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listing_id: listingId,
          session_date: sessionDate,
          session_time: sessionTime,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage("Session request sent!");
        router.push("/sessions");
        router.refresh();
      } else {
        setMessage(data.message || "Request failed");
      }
    } catch {
      setMessage("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card-surface p-6 shadow-sm space-y-6">
      <div className="space-y-1.5 pb-4 border-b border-line/40">
        <h3 className="font-bold text-lg text-ink flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-brand">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
          Schedule a Tutoring Session
        </h3>
        <p className="text-xs text-ink-muted leading-relaxed">
          Pick an available tutoring day. We will automatically calculate the next available date for your session.
        </p>
      </div>

      {isDataLoading ? (
        <div className="flex flex-col items-center justify-center py-8 space-y-2 text-ink-muted">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-brand border-t-transparent" />
          <p className="text-xs font-semibold">Loading tutor schedule...</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
              Select Tutoring Day
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {listingDetails?.available_days.split(',').map((day) => {
                const isSelected = selectedDayOfWeek === day;
                return (
                  <button
                    type="button"
                    key={day}
                    className={`relative flex items-center justify-center rounded-xl border py-2.5 px-3 text-xs font-bold transition-all focus:outline-none cursor-pointer ${
                      isSelected
                        ? "border-brand bg-brand text-white shadow-sm scale-[1.02]"
                        : "border-line bg-card text-ink hover:border-brand-hover hover:bg-brand-soft/20"
                    }`}
                    onClick={() => setSelectedDayOfWeek(day)}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            {!selectedDayOfWeek && (
              <p className="text-xs text-red-500 font-medium">✕ Please select a preferred tutoring day.</p>
            )}
            {sessionDate && (
              <div className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold px-3 py-1.5 rounded-lg mt-1">
                <span>📅 Scheduled Date:</span>
                <span className="font-bold">{sessionDate}</span>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted">
              Available Daily Hours
            </label>
            <div className="flex items-center gap-3 bg-brand-soft/40 px-4 py-3 rounded-xl border border-brand-light/60 text-brand">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 animate-pulse">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <div className="text-xs leading-none">
                <p className="font-bold text-ink">
                  {listingDetails?.start_time ? format(new Date(`2000-01-01T${listingDetails.start_time}`), "hh:mm a") : ''} - {listingDetails?.end_time ? format(new Date(`2000-01-01T${listingDetails.end_time}`), "hh:mm a") : ''}
                </p>
                <p className="text-[10px] text-ink-muted mt-1">Tutor local time range</p>
              </div>
            </div>
          </div>
        </>
      )}

      {message && (
        <div className={`p-3 rounded-xl text-xs font-semibold border ${
          message.includes("sent") 
            ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300" 
            : "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900/50 text-red-800 dark:text-red-300"
        }`}>
          {message}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || isDataLoading || !listingDetails}
        className="btn-primary w-full py-3 text-sm font-bold tracking-wide rounded-xl shadow-md transition-all active:scale-98 hover:shadow-lg disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
            Sending Request…
          </span>
        ) : (
          "Request Tutoring Session"
        )}
      </button>
    </form>
  );
}
