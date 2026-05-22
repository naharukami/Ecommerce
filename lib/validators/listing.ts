import { z } from "zod";

export const ListingSchema = z.object({
  subject_name: z
    .string()
    .min(1, "Subject name is required")
    .max(100, "Subject name cannot exceed 100 characters"),
  course_code: z
    .string()
    .max(20, "Course code cannot exceed 20 characters")
    .optional()
    .or(z.literal("")), // Allow empty string for optional fields
  description: z
    .string()
    .max(500, "Description cannot exceed 500 characters")
    .optional()
    .or(z.literal("")), // Allow empty string for optional fields
  rate_per_hour: z
    .number({ message: "Rate per hour must be a number" })
    .positive("Rate per hour must be a positive number")
    .max(10000, "Rate per hour cannot exceed 10,000"),
  available_days: z.string().min(1, "Please select at least one available day."),
  start_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid start time format (HH:mm)"),
  end_time: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Invalid end time format (HH:mm)"),
}).refine(
  (data) => {
    const [startHour, startMinute] = data.start_time.split(":").map(Number);
    const [endHour, endMinute] = data.end_time.split(":").map(Number);

    const startTimeInMinutes = startHour * 60 + startMinute;
    const endTimeInMinutes = endHour * 60 + endMinute;

    return endTimeInMinutes > startTimeInMinutes;
  },
  {
    message: "End time must be after start time.",
    path: ["end_time"],
  },
).refine(
  (data) => {
    const [startHour, startMinute] = data.start_time.split(":").map(Number);
    const [endHour, endMinute] = data.end_time.split(":").map(Number);

    const startTimeInMinutes = startHour * 60 + startMinute;
    const endTimeInMinutes = endHour * 60 + endMinute;
    const durationInMinutes = endTimeInMinutes - startTimeInMinutes;

    return durationInMinutes <= 240; // 4 hours * 60 minutes/hour
  },
  {
    message: "Session duration cannot exceed 4 hours.",
    path: ["end_time"],
  },
);

export type ListingInput = z.infer<typeof ListingSchema>;