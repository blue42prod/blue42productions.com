import { getUser } from "@netlify/identity";

export const TOPICS: Record<string, string> = {
  polls: "Weekly poll results",
  top5: "Top 5 player stats",
  photos: "Photos of the Week",
  news: "Other news and updates",
};

export const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export const cleanTopics = (t: unknown): string[] =>
  Array.isArray(t) ? [...new Set(t.map(String).filter((x) => x in TOPICS))] : [];

export const randomToken = () =>
  [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, "0")).join("");

// Admins: Identity users with the "admin" role, or emails listed in NOTIFY_ADMIN_EMAILS (comma separated).
export async function getAdmin() {
  const user = await getUser();
  if (!user || !user.email) return null;
  const list = (process.env.NOTIFY_ADMIN_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  const ok = (user.roles || []).includes("admin") || list.includes(user.email.toLowerCase());
  return ok ? user : null;
}

export const siteUrl = (req?: Request) => (process.env.URL || (req ? new URL(req.url).origin : "")).replace(/\/$/, "");
