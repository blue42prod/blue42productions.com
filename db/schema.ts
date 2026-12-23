import { pgTable, serial, text, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";

// One row per site account. user_id is the Netlify Identity user id.
export const subscribers = pgTable("subscribers", {
  userId: text("user_id").primaryKey(),
  email: text().notNull(),
  name: text().notNull().default(""),
  phone: text().notNull().default(""),
  emailOn: boolean("email_on").notNull().default(true),
  smsOn: boolean("sms_on").notNull().default(false),
  topics: text().array().notNull().default(["polls", "top5", "photos", "news"]),
  unsubToken: text("unsub_token").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Every notification sent from the admin send page, with delivery counts.
export const notifications = pgTable("notifications", {
  id: serial().primaryKey(),
  topic: text().notNull(),
  subject: text().notNull(),
  message: text().notNull(),
  link: text().notNull().default(""),
  sendEmail: boolean("send_email").notNull().default(true),
  sendSms: boolean("send_sms").notNull().default(false),
  status: text().notNull().default("queued"),
  jobToken: text("job_token"),
  emailSent: integer("email_sent").notNull().default(0),
  smsSent: integer("sms_sent").notNull().default(0),
  failed: integer().notNull().default(0),
  error: text().notNull().default(""),
  sentBy: text("sent_by").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at"),
});

export const creatorProfiles = pgTable("creator_profiles", {
  slug: text().primaryKey(),
  profile: jsonb().$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
