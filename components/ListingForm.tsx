"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ListingSchema, ListingInput } from "@/lib/validators/listing";
import { z } from "zod";

import { format, parse, isValid } from "date-fns";

// Calculate default start and end times
const now = new Date();
const defaultStartTime = format(now, "HH:mm");
const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);
const defaultEndTime = format(twoHoursLater, "HH:mm");

type FormErrors = {
  [K in keyof z.infer<typeof ListingSchema>]?: string[];
};

type ListingFormProps = {
  initial?: {
    id: number;
    subject_name: string;
    course_code: string | null;
    description: string | null;
    rate_per_hour: number | null;
    available_days: string | null;
    start_time: Date | null; // Stored as 'HH:mm:ss' in DB, but form will use 'HH:mm'
    end_time: Date | null; // Stored as 'HH:mm:ss' in DB, but form will use 'HH:mm'
    status: string;
  };
};

export function ListingForm({ initial }: ListingFormProps) {
  const router = useRouter();
  const isEdit = Boolean(initial);

  const [subjectName, setSubjectName] = useState(initial?.subject_name ?? "");
  const [courseCode, setCourseCode] = useState(initial?.course_code ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [ratePerHour, setRatePerHour] = useState(
    initial?.rate_per_hour?.toString() ?? "",
  );
  const [availableDays, setAvailableDays] = useState<string[]>(
    initial?.available_days ? initial.available_days.split(",") : [],
  );
  const [startTime, setStartTime] = useState(
    initial?.start_time ? format(initial.start_time, "HH:mm") : defaultStartTime,
  ); // HH:mm
  const [endTime, setEndTime] = useState(
    initial?.end_time ? format(initial.end_time, "HH:mm") : defaultEndTime,
  ); // HH:mm
  const [status, setStatus] = useState(initial?.status ?? "active");
  const [displayStartTime, setDisplayStartTime] = useState(
    initial?.start_time ? format(initial.start_time, "hh:mm a") : format(now, "hh:mm a"),
  );
  const [displayEndTime, setDisplayEndTime] = useState(
    initial?.end_time ? format(initial.end_time, "hh:mm a") : format(twoHoursLater, "hh:mm a"),
  );
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState({} as FormErrors);

  const handleTimeChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setDisplay: React.Dispatch<React.SetStateAction<string>>,
    setInternal: React.Dispatch<React.SetStateAction<string>>,
  ) => {
    const value = e.target.value;
    setDisplay(value);

    // Attempt to parse 12-hour time (e.g., "9 AM", "9:00 AM", "1:30 PM") into 24-hour "HH:mm"
    try {
      // Prioritize strict parsing
      let parsedDate = parse(value, "hh:mm a", new Date());
      if (isValid(parsedDate)) {
        setInternal(format(parsedDate, "HH:mm"));
        return;
      }
      // Fallback for less strict parsing (e.g., "9am", "9", "1300")
      // This part could be made more robust with more regex or specific parsing logic
      parsedDate = parse(value, "h a", new Date()); // "9 am"
      if (isValid(parsedDate)) {
        setInternal(format(parsedDate, "HH:mm"));
        return;
      }
      parsedDate = parse(value, "h:mm", new Date()); // "9:00" (no am/pm, assume current 12hr part)
      if (isValid(parsedDate)) {
        setInternal(format(parsedDate, "HH:mm"));
        return;
      }
      // If parsing fails, perhaps set an invalid state or keep previous valid state
      // For now, if invalid, it will stay at previous state or become an empty string which Zod will catch
      setInternal(""); // Set to empty string if parsing fails
    } catch (error) {
      setInternal(""); // Set to empty string if parsing fails
    }
  };

  const handleTimeBlur = (
    e: React.FocusEvent<HTMLInputElement>,
    setDisplay: React.Dispatch<React.SetStateAction<string>>,
    internalTime: string,
  ) => {
    // Reformat the displayed time to a consistent 12-hour format on blur
    if (internalTime) {
      const date = parse(internalTime, "HH:mm", new Date());
      if (isValid(date)) {
        setDisplay(format(date, "hh:mm a"));
      }
    } else {
      setDisplay(""); // Clear if internal time is empty
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setFormErrors({});

    const formData: ListingInput = {
      subject_name: subjectName,
      course_code: courseCode,
      description: description,
      rate_per_hour: ratePerHour ? Number(ratePerHour) : 0,
      available_days: availableDays.join(","),
      start_time: startTime,
      end_time: endTime,
    };

    const validation = ListingSchema.safeParse(formData);

    if (!validation.success) {
      setFormErrors(validation.error.flatten().fieldErrors);
      setLoading(false);
      return;
    }

    // Client-side time validation
    const [startHour, startMinute] = startTime.split(":").map(Number);
    const [endHour, endMinute] = endTime.split(":").map(Number);

    const startDate = new Date();
    startDate.setHours(startHour, startMinute, 0, 0);
    const endDate = new Date();
    endDate.setHours(endHour, endMinute, 0, 0);

    // If end time is earlier than start time, assume it's on the next day
    if (endDate <= startDate) {
      endDate.setDate(endDate.getDate() + 1);
    }

    if (endDate <= startDate) {
      setFormErrors((prev) => ({
        ...prev,
        end_time: ["End time must be after start time."],
      }));
      setLoading(false);
      return;
    }

    const duration = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60); // duration in hours
    if (duration > 4) {
      setFormErrors((prev) => ({
        ...prev,
        end_time: ["Session duration cannot exceed 4 hours."],
      }));
      setLoading(false);
      return;
    }

    try {
      const url = isEdit ? `/api/listings/${initial!.id}` : "/api/listings";
      const method = isEdit ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...validation.data, status: status }), // Use validated data
      });

      const data = await response.json();

      if (response.ok) {
        router.push("/tutor/dashboard");
        router.refresh();
      } else {
        if (data.errors) {
          setFormErrors(data.errors);
        } else {
          setMessage(data.message || "Save failed");
        }
      }
    } catch {
      setMessage("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-md border-0 py-2 px-3 ring-1 ring-inset ring-line focus:ring-2 focus:ring-brand bg-card";

  return (
    <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Subject *</label>
        <input
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          className={inputClass}
        />
        {formErrors.subject_name && (
          <p className="mt-1 text-sm text-red-600">
            {formErrors.subject_name[0]}
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Course code</label>
        <input
          value={courseCode}
          onChange={(e) => setCourseCode(e.target.value)}
          className={inputClass}
        />
        {formErrors.course_code && (
          <p className="mt-1 text-sm text-red-600">
            {formErrors.course_code[0]}
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputClass}
        />
        {formErrors.description && (
          <p className="mt-1 text-sm text-red-600">
            {formErrors.description[0]}
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Rate per hour (₱)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={ratePerHour}
          onChange={(e) => setRatePerHour(e.target.value)}
          className={inputClass}
        />
        {formErrors.rate_per_hour && (
          <p className="mt-1 text-sm text-red-600">
            {formErrors.rate_per_hour[0]}
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Available Days</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ].map((day) => (
            <div
              key={day}
              className={`relative flex cursor-pointer items-center justify-center rounded-md border py-2 px-3 text-sm font-medium transition-colors focus:outline-none ${
                availableDays.includes(day)
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-card text-ink"
              }`}
              onClick={() => {
                if (availableDays.includes(day)) {
                  setAvailableDays(availableDays.filter((d) => d !== day));
                } else {
                  setAvailableDays([...availableDays, day]);
                }
              }}
            >
              {day}
            </div>
          ))}
        </div>
        {formErrors.available_days && (
          <p className="mt-1 text-sm text-red-600">
            {formErrors.available_days[0]}
          </p>
        )}
      </div>
      <div className="flex gap-4">
        <div className="w-1/2">
          <label className="block text-sm font-medium mb-1">Start Time *</label>
          <input
            type="text"
            value={displayStartTime}
            onChange={(e) => handleTimeChange(e, setDisplayStartTime, setStartTime)}
            onBlur={(e) => handleTimeBlur(e, setDisplayStartTime, startTime)}
            className={inputClass}
            placeholder="e.g., 9:00 AM"
          />
          {formErrors.start_time && (
            <p className="mt-1 text-sm text-red-600">
              {formErrors.start_time[0]}
            </p>
          )}
        </div>
        <div className="w-1/2">
          <label className="block text-sm font-medium mb-1">End Time *</label>
          <input
            type="text"
            value={displayEndTime}
            onChange={(e) => handleTimeChange(e, setDisplayEndTime, setEndTime)}
            onBlur={(e) => handleTimeBlur(e, setDisplayEndTime, endTime)}
            className={inputClass}
            placeholder="e.g., 5:00 PM"
          />
          {formErrors.end_time && (
            <p className="mt-1 text-sm text-red-600">
              {formErrors.end_time[0]}
            </p>
          )}
        </div>
      </div>
      {isEdit && (
        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={inputClass}
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      )}
      {message && <p className="text-sm text-red-500">{message}</p>}
      <button
        type="submit"
        disabled={loading}
        className="btn-primary disabled:opacity-50"
      >
        {loading ? "Saving…" : isEdit ? "Update listing" : "Create listing"}
      </button>
    </form>
  );
}
