import type { Config } from "@netlify/functions";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { subscribers } from "../../db/schema.js";

const page = (title: string, body: string, status = 200) =>
  new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Blue 42 Productions</title>
<style>body{font:17px/1.7 system-ui,sans-serif;background:#070B20;color:#F2F5FF;display:grid;place-items:center;min-height:100vh;margin:0;padding:1.5rem}main{max-width:460px;text-align:center}h1{font-size:1.8rem;margin:0 0 .5rem}button,a.b{border:0;border-radius:999px;padding:.8rem 1.6rem;font:700 1rem system-ui;background:#1647FF;color:#fff;cursor:pointer;text-decoration:none;display:inline-block;margin-top:1rem}a{color:#8FAAFF}</style></head>
<body><main><img src="/logo-dark.png" alt="Blue 42 Productions" width="64" height="64" style="border-radius:12px"><h1>${title}</h1>${body}</main></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });

export default async (req: Request) => {
  const url = new URL(req.url);
  const t = (url.searchParams.get("t") || "").replace(/[^a-f0-9]/g, "").slice(0, 64);
  if (!t) return page("Link not valid", `<p>This unsubscribe link is incomplete. You can change your alerts on <a href="/account/">your account page</a>.</p>`, 400);
  const [s] = await db.select().from(subscribers).where(eq(subscribers.unsubToken, t));
  if (!s) return page("Link not valid", `<p>We couldn't find that subscription. You can change your alerts on <a href="/account/">your account page</a>.</p>`, 404);
  const what = "emails";
  // GET only shows a confirm button, so link scanners in inboxes can't unsubscribe people by accident.
  if (req.method === "POST") {
    await db.update(subscribers).set({ emailOn: false, updatedAt: new Date() }).where(eq(subscribers.userId, s.userId));
    return page("You're unsubscribed", `<p>You won't get any more Blue 42 ${what}. Changed your mind? Turn them back on from <a href="/account/">your account page</a>.</p><a class="b" href="/">Back to Blue 42</a>`);
  }
  return page("Unsubscribe?", `<p>Stop all Blue 42 ${what}?</p><form method="POST"><button type="submit">Yes, unsubscribe</button></form><p style="margin-top:1.5rem"><a href="/account/">Pick which alerts you get instead</a></p>`);
};

export const config: Config = { path: "/api/unsubscribe" };
