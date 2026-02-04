CREATE TYPE "public"."tone" AS ENUM('professional', 'casual', 'storytelling');--> statement-breakpoint
CREATE TABLE "preset" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"tone" "tone" DEFAULT 'professional' NOT NULL,
	"keywords" text[],
	"instructions" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "post" ADD COLUMN "title" text;--> statement-breakpoint
ALTER TABLE "post" ADD COLUMN "metadata" jsonb;--> statement-breakpoint
ALTER TABLE "preset" ADD CONSTRAINT "preset_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "preset_user_idx" ON "preset" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "post_scheduled_idx" ON "post" USING btree ("scheduled_for");