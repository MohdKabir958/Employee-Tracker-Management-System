// utils/format.js

/**
 * Converts a date string or Date object to a readable local date and time string
 * e.g., "2025-08-23T10:45:00Z" → "23/08/2025, 10:45 AM"
 */
export const formatDateTime = (dateString) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleString();
};

/**
 * Converts total minutes to a formatted hours and minutes string
 * e.g., 135 → "2h 15m"
 */
export const formatMinutesToHours = (minutes) => {
  if (minutes == null) return "0h 0m";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hrs}h ${mins}m`;
};

/**
 * Returns number of days in a month
 * year: 2025, month: 7 (August, 0-indexed) → 31
 */
export const getMonthDays = (year, month) => {
  return new Date(year, month + 1, 0).getDate();
};
