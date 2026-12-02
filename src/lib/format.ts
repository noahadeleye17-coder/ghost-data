const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** "4 Dec 2026" */
export function formatDate(ms: number): string {
  return dateFmt.format(ms);
}

const DAY = 24 * 60 * 60 * 1000;

/** "today", "3 days ago", "5 months ago", "2 years ago" */
export function timeAgo(ms: number, now: number): string {
  // Count calendar days in local time, so last night's email is "yesterday", not "today".
  const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((startOfDay(now) - startOfDay(ms)) / DAY);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return months === 1 ? "1 month ago" : `${months} months ago`;
  const years = Math.floor(days / 365);
  return years <= 1 ? "1 year ago" : `${years} years ago`;
}
