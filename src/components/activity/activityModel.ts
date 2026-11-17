/**
 * ACTIVITY: the rows of the Activity page in every portal (server:
 * API/activity/activityRouter.ts). Who did what, where, when and how.
 * Plain words only: the labels below are what each audience reads.
 */

export type ActivityAudience = "staff" | "csm" | "lawyer" | "member";

export interface ActivityItem {
  id: string;
  at: string;
  who: { name: string; email?: string; role: string; via: string; you: boolean };
  what: { label: string; category: string; action?: string; target?: string; fields: string[]; details: Record<string, unknown> };
  where: { portal: string; page: string | null; route?: string };
  how: { method?: string; status?: number; device: string | null; ip?: string; durationMs?: number };
  member?: { id: string; name: string };
  lawyer?: { id: string; name: string };
}

export const ACTIVITY_PATH: Record<ActivityAudience, string> = {
  staff: "/api/dashboard/activity",
  csm: "/api/csm/activity",
  lawyer: "/api/provider/activity",
  member: "/api/client-status/me/activity",
};

export const CATEGORY_LABELS: Record<string, string> = {
  profile: "Profile",
  document: "Documents",
  call: "Calls",
  handoff: "Next steps",
  matter: "Matters",
  obligation: "Deadlines",
  membership: "Membership",
  message: "Messages",
  quote: "Quotes",
  opportunity: "Opportunities",
  task: "Tasks",
  contact: "Contacts",
  note: "Notes",
  lawyer: "Lawyers",
  finance: "Finance",
  settings: "Settings",
  privacy: "Privacy",
  auth: "Sign-ins",
  other: "Other",
};

/** Categories offered in the filter, per audience (what that person can actually get). */
export const CATEGORIES_FOR: Record<ActivityAudience, string[]> = {
  staff: ["profile", "document", "call", "handoff", "matter", "obligation", "membership", "message", "quote", "opportunity", "task", "contact", "note", "lawyer", "finance", "settings", "privacy", "auth", "other"],
  csm: ["profile", "document", "call", "handoff", "matter", "obligation", "membership", "message", "quote", "opportunity", "task", "contact", "note", "other"],
  lawyer: ["profile", "document", "call", "handoff", "matter", "obligation", "message", "lawyer"],
  member: ["profile", "document", "call", "handoff", "matter", "obligation", "membership", "message", "quote", "privacy"],
};

export const PORTAL_LABELS: Record<string, string> = {
  dashboard: "Staff dashboard",
  csm: "CSM portal",
  lawyer: "Lawyer portal",
  status: "Member portal",
  partner: "Partner portal",
  public: "Website",
  system: "Automatic",
};

export const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  staff: "Staff",
  csm: "CSM",
  lawyer: "Lawyer",
  member: "Member",
  partner: "Partner",
  system: "Automatic",
  anonymous: "Visitor",
};

const DETAIL_LABELS: Record<string, string> = {
  stage: "Stage",
  status: "Status",
  type: "Type",
  kind: "Kind",
  area: "Area",
  consent: "Recording",
  scheduledAt: "Call time",
  dueAt: "Due",
  role: "Role",
  priority: "Priority",
  decision: "Decision",
  channel: "Channel",
  language: "Language",
  country: "Country",
  durationMinutes: "Minutes",
  minutes: "Minutes",
};

function words(v: string): string {
  return v.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
}

function isoish(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}(T|$)/.test(v);
}

/** "Stage: filing · Call time: 20 Nov, 09:00". */
export function detailText(details: Record<string, unknown>, timeZone?: string): string {
  return Object.entries(details)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => {
      const label = DETAIL_LABELS[k] ?? words(k);
      const value = typeof v === "string" && isoish(v) ? formatWhen(v, timeZone) : typeof v === "boolean" ? (v ? "yes" : "no") : words(String(v));
      return `${label}: ${value}`;
    })
    .join(" · ");
}

/** "Changed: stage, due date". Field names in words. */
export function fieldsText(fields: string[]): string {
  if (!fields.length) return "";
  const shown = fields.slice(0, 6).map(words);
  return `Changed: ${shown.join(", ")}${fields.length > 6 ? ` and ${fields.length - 6} more` : ""}`;
}

export function formatWhen(iso: string, timeZone?: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone });
}

/** "4 min ago", "3 h ago", "2 days ago"; empty past a week (the date says it). */
export function ago(iso: string, now = Date.now()): string {
  const ms = now - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "";
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.floor(h / 24);
  return days <= 7 ? `${days} day${days === 1 ? "" : "s"} ago` : "";
}

/** "Member portal, /status/profile" → the screen in words for members and lawyers. */
export function whereText(item: ActivityItem): string {
  const portal = PORTAL_LABELS[item.where.portal] ?? item.where.portal;
  return item.where.page ? `${portal}, ${item.where.page}` : portal;
}

/** "Chrome on Mac · POST 201 · 203.0.113.9". The parts each audience gets from the server. */
export function howText(item: ActivityItem): string {
  const parts: string[] = [];
  if (item.how.device) parts.push(item.how.device);
  if (item.how.method) parts.push(`${item.how.method}${item.how.status ? ` ${item.how.status}` : ""}`);
  if (item.how.ip) parts.push(item.how.ip);
  if (item.who.via === "staff_bypass") parts.push("as ILP staff");
  return parts.join(" · ");
}
