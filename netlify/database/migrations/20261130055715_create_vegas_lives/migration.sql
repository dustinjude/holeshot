CREATE TABLE "vegas_lives" (
	"owner" text PRIMARY KEY,
	"revision" integer NOT NULL,
	"snapshot" jsonb NOT NULL
);
