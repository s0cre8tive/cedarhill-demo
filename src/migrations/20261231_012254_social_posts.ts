import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** The social post planner (Marketing): one table for planned posts. Safe to run twice. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN CREATE TYPE "public"."enum_social_posts_status" AS ENUM('draft', 'pending', 'approved', 'posted'); EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE TABLE IF NOT EXISTS "social_posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"caption" varchar NOT NULL,
  	"image_id" integer,
  	"date" timestamp(3) with time zone NOT NULL,
  	"on_facebook" boolean DEFAULT true,
  	"on_instagram" boolean DEFAULT true,
  	"on_tik_tok" boolean DEFAULT false,
  	"on_you_tube" boolean DEFAULT false,
  	"status" "enum_social_posts_status" DEFAULT 'draft' NOT NULL,
  	"link" varchar,
  	"written_by" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN IF NOT EXISTS "social_posts_id" integer;
  DO $$ BEGIN ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE INDEX IF NOT EXISTS "social_posts_image_idx" ON "social_posts" USING btree ("image_id");
  CREATE INDEX IF NOT EXISTS "social_posts_updated_at_idx" ON "social_posts" USING btree ("updated_at");
  CREATE INDEX IF NOT EXISTS "social_posts_created_at_idx" ON "social_posts" USING btree ("created_at");
  DO $$ BEGIN ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_social_posts_fk" FOREIGN KEY ("social_posts_id") REFERENCES "public"."social_posts"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_social_posts_id_idx" ON "payload_locked_documents_rels" USING btree ("social_posts_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_social_posts_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_social_posts_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "social_posts_id";
  DROP TABLE IF EXISTS "social_posts" CASCADE;
  DROP TYPE IF EXISTS "public"."enum_social_posts_status";`)
}
