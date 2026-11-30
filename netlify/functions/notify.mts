import type { Config } from "@netlify/functions";
import { desc } from "drizzle-orm";
import { db } from "../../db/index.js";
import { notifications, subscribers } from "../../db/schema.js";
import { json, getAdmin, TOPICS, randomToken, siteUrl } from "../lib/notify-shared.js";

// Admin-only: GET returns subscriber counts and send history. POST queues a notification for sending.
export default async (req: Request) => {
  const admin = await getAdmin();
  if (!admin) return json({ error: "Only admins can send notifications." }, 403);

  if (req.method === "GET") {
    const subs = await db.select({ topics: subscribers.topics, emailOn: subscribers.emailOn }).from(subscribers);
    const counts = Object.fromEntries(Object.keys(TOPICS).map((t) => {
      const on = subs.filter((s) => s.topics.includes(t));
      return [t, { email: on.filter((s) => s.emailOn).length }];
    }));
    const history = await db.select({
      id: notifications.id, topic: notifications.topic, subject: notifications.subject, status: notifications.status,
      emailSent: notifications.emailSent, failed: notifications.failed, error: notifications.error,
      sentBy: notifications.sentBy, createdAt: notifications.createdAt,
    }).from(notifications).orderBy(desc(notifications.id)).limit(25);
    return json({
      total: subs.length,
      counts,
      history,
      configured: !!(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL),
    });
  }

  if (req.method === "POST") {
    let b: any;
    try { b = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
    const topic = String(b.topic || "");
    const subject = String(b.subject || "").trim().slice(0, 150);
    const message = String(b.message || "").trim().slice(0, 5000);
    const link = String(b.link || "").trim().slice(0, 500);
    if (!(topic in TOPICS)) return json({ error: "Pick a topic." }, 422);
    if (!subject || !message) return json({ error: "Add a subject and a message." }, 422);
    if (link && !/^(https?:\/\/|\/)/.test(link)) return json({ error: "The link must start with / or https://" }, 422);
    // Without Brevo settings the send runs in preview mode: recipients are counted but nothing is delivered.

    const jobToken = randomToken();
    const [n] = await db.insert(notifications).values({
      topic, subject, message, link, sendEmail: true, sendSms: false, jobToken, status: "sending", sentBy: admin.email || "",
    }).returning({ id: notifications.id });

    // Hand off to the background worker so big lists don't time out. The one-time token proves the job is real.
    const r = await fetch(`${new URL(req.url).origin}/.netlify/functions/notify-worker-background`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: n.id, token: jobToken, site: siteUrl(req) }),
    }).catch(() => null);
    if (!r || r.status >= 400) return json({ error: "Couldn't start sending. Try again in a minute." }, 502);
    return json({ ok: true, id: n.id }, 202);
  }
  return json({ error: "Method not allowed" }, 405);
};

export const config: Config = { path: "/api/notify" };
