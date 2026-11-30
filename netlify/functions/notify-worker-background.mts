import { and, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { notifications, subscribers } from "../../db/schema.js";
import { TOPICS } from "../lib/notify-shared.js";

const BREVO = "https://api.brevo.com/v3";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

async function brevo(path: string, body: unknown) {
  const r = await fetch(BREVO + path, {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY!, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Brevo ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

// Run tasks with limited concurrency.
async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}

function emailHtml(o: { subject: string; message: string; link: string; topicLabel: string; name: string; site: string; unsub: string }) {
  const paras = esc(o.message).split(/\n{2,}/).map((p) => `<p style="margin:0 0 16px">${p.replace(/\n/g, "<br>")}</p>`).join("");
  const btn = o.link ? `<p style="margin:24px 0"><a href="${esc(o.link)}" style="background:#1647FF;color:#fff;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:999px;display:inline-block">See it on Blue 42</a></p>` : "";
  return `<!doctype html><html><body style="margin:0;background:#F1F5FF;font-family:Arial,Helvetica,sans-serif;color:#0C1330">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#F1F5FF;padding:24px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:#070B20;padding:20px 28px"><img src="${o.site}/logo-dark.png" width="44" height="44" alt="Blue 42 Productions" style="border-radius:10px;vertical-align:middle"> <span style="color:#fff;font-weight:700;font-size:16px;vertical-align:middle;margin-left:10px">Blue 42 Productions</span></td></tr>
<tr><td style="padding:28px;font-size:16px;line-height:1.6">
<p style="margin:0 0 8px;color:#1647FF;font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.06em">${esc(o.topicLabel)}</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2">${esc(o.subject)}</h1>
${o.name ? `<p style="margin:0 0 16px">Hey ${esc(o.name.split(" ")[0])},</p>` : ""}${paras}${btn}
</td></tr>
<tr><td style="padding:18px 28px;border-top:1px solid #EEF1FA;font-size:12px;color:#667090;line-height:1.6">You're getting this because you signed up for ${esc(o.topicLabel.toLowerCase())} alerts at Blue 42 Productions.<br><a href="${o.site}/account/" style="color:#1647FF">Change your alerts</a> · <a href="${o.unsub}" style="color:#1647FF">Unsubscribe from emails</a></td></tr>
</table></td></tr></table></body></html>`;
}

export default async (req: Request) => {
  let b: any;
  try { b = await req.json(); } catch { return; }
  const id = Number(b.id), token = String(b.token || "");
  if (!id || !token) return;
  // Claim the job: only works once, with the token created by the admin send endpoint.
  const [n] = await db.update(notifications).set({ jobToken: null })
    .where(and(eq(notifications.id, id), eq(notifications.jobToken, token))).returning();
  if (!n) return;

  const site = String(b.site || process.env.URL || "").replace(/\/$/, "");
  const link = n.link.startsWith("/") ? site + n.link : n.link;
  const topicLabel = TOPICS[n.topic] || "Blue 42";
  const list = await db.select().from(subscribers).where(sql`${n.topic} = ANY(${subscribers.topics})`);
  let emailSent = 0, failed = 0;
  const errors = new Set<string>();
  const fail = (e: unknown) => { failed++; errors.add(String((e as Error)?.message || e).slice(0, 200)); };
  const recipients = list.filter((s) => s.emailOn && s.email);

  // Preview mode until Brevo is configured: count who would get it, deliver nothing.
  if (!process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) {
    await db.update(notifications).set({
      status: "preview", emailSent: recipients.length,
      error: "Not delivered: set BREVO_API_KEY and BREVO_SENDER_EMAIL to send for real.", finishedAt: new Date(),
    }).where(eq(notifications.id, id));
    return;
  }

  {
    const sender = { email: process.env.BREVO_SENDER_EMAIL!, name: process.env.BREVO_SENDER_NAME || "Blue 42 Productions" };
    await pool(recipients, 8, async (s) => {
      const unsub = `${site}/api/unsubscribe?t=${s.unsubToken}`;
      try {
        await brevo("/smtp/email", {
          sender, to: [{ email: s.email, ...(s.name ? { name: s.name } : {}) }], subject: n.subject,
          htmlContent: emailHtml({ subject: n.subject, message: n.message, link, topicLabel, name: s.name, site, unsub }),
          textContent: `${n.subject}\n\n${n.message}${link ? `\n\n${link}` : ""}\n\n---\nChange your alerts: ${site}/account/\nUnsubscribe: ${unsub}`,
          headers: { "List-Unsubscribe": `<${unsub}>` }, tags: ["blue42", n.topic],
        });
        emailSent++;
      } catch (e) { fail(e); }
    });
  }

  await db.update(notifications).set({
    status: failed && !emailSent ? "failed" : "sent", emailSent, failed,
    error: [...errors].slice(0, 3).join(" | "), finishedAt: new Date(),
  }).where(eq(notifications.id, id));
};
