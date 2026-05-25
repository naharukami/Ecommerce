import { format } from "date-fns";

const minDate = "2026-05-26"; // Tomorrow
const bookedDates: string[] = []; // Empty for now

function isSessionBeforeMinBookingDay(sessionDate: string): boolean {
  return sessionDate < minDate;
}

const getNextAvailableDate = (day: string) => {
  let nextDate = new Date("2026-05-25T14:38:00+08:00"); // Simulate user's current date
  if (isSessionBeforeMinBookingDay(format(nextDate, 'yyyy-MM-dd'))) {
      nextDate = new Date(minDate); // tomorrow: 2026-05-26
  }
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const targetDayIndex = days.indexOf(day);
  if (targetDayIndex === -1) return null;

  console.log("nextDate start:", nextDate.toString());
  console.log("targetDayIndex:", targetDayIndex);

  for (let i = 0; i < 7; i++) {
    const currentDate = new Date(nextDate);
    currentDate.setDate(nextDate.getDate() + i);
    const currentDayIndex = currentDate.getDay();
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    console.log(`i=${i}: currentDate=${currentDate.toDateString()} (getDay=${currentDayIndex}), dateStr=${dateStr}`);
    if (currentDayIndex === targetDayIndex) {
      if (!bookedDates.includes(dateStr) && !isSessionBeforeMinBookingDay(dateStr)) {
        return dateStr;
      } else {
        console.log(`Matched day but excluded: booked=${bookedDates.includes(dateStr)}, beforeMin=${isSessionBeforeMinBookingDay(dateStr)}`);
      }
    }
  }
  return null;
};

console.log("Result:", getNextAvailableDate("Wednesday"));
