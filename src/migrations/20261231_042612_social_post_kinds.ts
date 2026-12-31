import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Social post planner: kinds of post (carousel, reel, story), a carousel's photos and a reel's or story's video. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$ BEGIN
    CREATE TYPE "public"."enum_social_posts_kind" AS ENUM('post', 'carousel', 'reel', 'story');
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE TABLE IF NOT EXISTS "social_posts_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "kind" "enum_social_posts_kind" DEFAULT 'post' NOT NULL;
  ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "video_id" integer;
  DO $$ BEGIN
    ALTER TABLE "social_posts_rels" ADD CONSTRAINT "social_posts_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."social_posts"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    ALTER TABLE "social_posts_rels" ADD CONSTRAINT "social_posts_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN
    ALTER TABLE "social_posts" ADD CONSTRAINT "social_posts_video_id_media_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  EXCEPTION WHEN duplicate_object THEN null; END $$;
  CREATE INDEX IF NOT EXISTS "social_posts_rels_order_idx" ON "social_posts_rels" USING btree ("order");
  CREATE INDEX IF NOT EXISTS "social_posts_rels_parent_idx" ON "social_posts_rels" USING btree ("parent_id");
  CREATE INDEX IF NOT EXISTS "social_posts_rels_path_idx" ON "social_posts_rels" USING btree ("path");
  CREATE INDEX IF NOT EXISTS "social_posts_rels_media_id_idx" ON "social_posts_rels" USING btree ("media_id");
  CREATE INDEX IF NOT EXISTS "social_posts_video_idx" ON "social_posts" USING btree ("video_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP TABLE IF EXISTS "social_posts_rels" CASCADE;
  ALTER TABLE "social_posts" DROP CONSTRAINT IF EXISTS "social_posts_video_id_media_id_fk";
  DROP INDEX IF EXISTS "social_posts_video_idx";
  ALTER TABLE "social_posts" DROP COLUMN IF EXISTS "kind";
  ALTER TABLE "social_posts" DROP COLUMN IF EXISTS "video_id";
  DROP TYPE IF EXISTS "public"."enum_social_posts_kind";`)
}
