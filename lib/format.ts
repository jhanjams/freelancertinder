export const EMPLOYMENT_LABEL: Record<string, string> = { freelance: "Freelance", full_time: "Full-time", part_time: "Part-time", temporary: "Temporary", contract: "Contract", hourly: "Hourly", daily_wage: "Daily wage" };
export const UNIT_LABEL: Record<string, string> = { hour: "/hr", day: "/day", month: "/month", project: " fixed" };
export const AVAIL_LABEL: Record<string, string> = { immediate: "Immediately", within_2_weeks: "Within 2 weeks", within_1_month: "Within 1 month", flexible: "Flexible" };
export const MODE_LABEL: Record<string, string> = { remote: "Remote", onsite: "On-site", hybrid: "Hybrid", any: "Any" };
export const STATUS_COLORS: Record<string, string> = {
  submitted: "bg-sky-500/15 text-sky-700 dark:text-sky-300", under_review: "bg-violet-500/15 text-violet-700 dark:text-violet-300", shortlisted: "bg-amber-500/20 text-amber-800 dark:text-amber-300",
  interview_requested: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300", mutual_match: "bg-gold/30 text-navy dark:text-gold", accepted: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  rejected: "bg-rose-500/15 text-rose-700 dark:text-rose-300", withdrawn: "bg-slate-500/15 text-slate-600 dark:text-slate-300", hired: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300",
};
export function inr(n: number | null | undefined) { return n == null ? "—" : "₹" + Math.round(n).toLocaleString("en-IN"); }
export function payRange(min: number | null, max: number | null, unit: string, negotiable?: boolean) {
  const u = UNIT_LABEL[unit] || "";
  const s = min && max && min !== max ? `${inr(min)} – ${inr(max)}` : inr(max ?? min);
  return s + u + (negotiable ? " · negotiable" : "");
}
/** Normalise Indian mobile numbers to "+91 98765 43210"; returns null if invalid. */
export function normalisePhone(raw: string): string | null {
  const d = raw.replace(/[^\d+]/g, "").replace(/^\+?91/, "").replace(/^0/, "");
  if (!/^[6-9]\d{9}$/.test(d)) return null;
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}
export function timeAgo(ts: string) {
  const d = new Date(ts.includes("T") ? ts : ts.replace(" ", "T") + "Z").getTime();
  const s = Math.max(1, Math.round((Date.now() - d) / 1000));
  if (s < 60) return "just now"; if (s < 3600) return Math.floor(s / 60) + "m ago"; if (s < 86400) return Math.floor(s / 3600) + "h ago";
  if (s < 86400 * 14) return Math.floor(s / 86400) + "d ago"; return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
export const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
