import type { Config } from "@netlify/functions";
import { getUser } from "@netlify/identity";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { subscribers } from "../../db/schema.js";
import { json, cleanTopics, randomToken, getAdmin } from "../lib/notify-shared.js";

const view = (s: typeof subscribers.$inferSelect, isAdmin: boolean, canEditCreator: boolean) => ({
  email: s.email, name: s.name, emailOn: s.emailOn, topics: s.topics, isAdmin, canEditCreator,
});

export default async (req: Request) => {
  const user = await getUser();
  if (!user || !user.email) return json({ error: "Please log in." }, 401);
  const isAdmin = !!(await getAdmin());
  const canEditCreator = !!user.roles?.some((role) => role === "admin" || role.startsWith("creator:"));
  const [existing] = await db.select().from(subscribers).where(eq(subscribers.userId, user.id));

  if (req.method === "GET") {
    if (existing) {
      // Keep the email in sync with the account's (confirmed) login email.
      if (existing.email !== user.email) await db.update(subscribers).set({ email: user.email }).where(eq(subscribers.userId, user.id));
      return json(view({ ...existing, email: user.email }, isAdmin, canEditCreator));
    }
    // First visit after signup: create the row from the choices saved at signup.
    const m = (user.userMetadata || {}) as Record<string, unknown>;
    const topics = cleanTopics(m.topics);
    const [row] = await db.insert(subscribers).values({
      userId: user.id, email: user.email, name: String(m.full_name || "").slice(0, 80),
      emailOn: m.email_on !== false,
      topics: Array.isArray(m.topics) ? topics : undefined, unsubToken: randomToken(),
    }).onConflictDoNothing().returning();
    const [s] = row ? [row] : await db.select().from(subscribers).where(eq(subscribers.userId, user.id));
    return json(view(s, isAdmin, canEditCreator));
  }

  if (req.method === "PUT") {
    let b: any;
    try { b = await req.json(); } catch { return json({ error: "Bad request" }, 400); }
    const values = {
      email: user.email, name: String(b.name || "").slice(0, 80), emailOn: !!b.emailOn,
      topics: cleanTopics(b.topics), updatedAt: new Date(),
    };
    const [s] = existing
      ? await db.update(subscribers).set(values).where(eq(subscribers.userId, user.id)).returning()
      : await db.insert(subscribers).values({ userId: user.id, unsubToken: randomToken(), ...values }).returning();
    return json(view(s, isAdmin, canEditCreator));
  }

  if (req.method === "DELETE") {
    await db.delete(subscribers).where(eq(subscribers.userId, user.id));
    return json({ ok: true });
  }
  return json({ error: "Method not allowed" }, 405);
};

export const config: Config = { path: "/api/account" };
