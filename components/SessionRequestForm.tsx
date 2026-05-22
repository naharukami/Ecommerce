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

          for (let i = 0; i < 7; i++) {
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

        for (let i = 0; i < 7; i++) {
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
    <form onSubmit={handleSubmit} className="panel-surface space-y-4 p-5">
      <h3 className="font-semibold">Request a tutoring session</h3>
      <p className="text-sm text-ink-muted">
        Please select an available day for your session.
      </p>
      {isDataLoading ? (
        <p className="text-ink-muted">Loading availability...</p>
      ) : (
        <>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Preferred day
            </label>
            <div className="flex flex-wrap gap-2">
              {listingDetails?.available_days.split(',').map((day) => (
                <div
                  key={day}
                  className={`relative flex cursor-pointer items-center justify-center rounded-md border py-2 px-3 text-sm font-medium transition-colors focus:outline-none ${
                    selectedDayOfWeek === day
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-card text-ink"
                  }`}
                  onClick={() => setSelectedDayOfWeek(day)}
                >
                  {day}
                </div>
              ))}
            </div>
            {!selectedDayOfWeek && (
              <p className="text-sm text-red-500 mt-2">Please select an available day.</p>
            )}
            {sessionDate && (
              <p className="text-sm text-ink-muted mt-2">
                Selected date: <span className="font-semibold">{sessionDate}</span>
              </p>
            )}
          </div>
          <div>
            <p className="mb-1 text-sm font-medium">
              Available time: <span className="text-base font-bold text-ink">{listingDetails?.start_time ? format(new Date(`2000-01-01T${listingDetails.start_time}`), "hh:mm a") : ''} - {listingDetails?.end_time ? format(new Date(`2000-01-01T${listingDetails.end_time}`), "hh:mm a") : ''}</span>
            </p>
          </div>
        </>
      )}
      {message && (
        <p
          className={`text-sm ${message.includes("sent") ? "text-brand" : "text-red-500"}`}
        >
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={loading || isDataLoading || !listingDetails}
        className="btn-primary w-full disabled:opacity-50"
      >
        {loading ? "Sending…" : "Request session"}
      </button>
    </form>
  );
}
