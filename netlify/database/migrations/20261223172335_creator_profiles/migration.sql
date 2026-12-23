CREATE TABLE "creator_profiles" (
	"slug" text PRIMARY KEY,
	"profile" jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
