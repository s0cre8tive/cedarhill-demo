import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// A church's statement of beliefs (Brand & Church Details) and each leader's longer story.
// Safe to run twice: the preview and the live site share one database.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "brand_beliefs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar NOT NULL,
  	"refs" varchar
  );
  
  CREATE TABLE IF NOT EXISTS "_brand_v_version_beliefs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"text" varchar NOT NULL,
  	"refs" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "leaders" ADD COLUMN IF NOT EXISTS "story" varchar;
  ALTER TABLE "_leaders_v" ADD COLUMN IF NOT EXISTS "version_story" varchar;
  ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "beliefs_intro" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_beliefs_intro" varchar;
  DO $$ BEGIN ALTER TABLE "brand_beliefs" ADD CONSTRAINT "brand_beliefs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."brand"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
  DO $$ BEGIN ALTER TABLE "_brand_v_version_beliefs" ADD CONSTRAINT "_brand_v_version_beliefs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_brand_v"("id") ON DELETE cascade ON UPDATE no action; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
  CREATE INDEX IF NOT EXISTS "brand_beliefs_order_idx" ON "brand_beliefs" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "brand_beliefs_parent_id_idx" ON "brand_beliefs" USING btree ("_parent_id");
  CREATE INDEX IF NOT EXISTS "_brand_v_version_beliefs_order_idx" ON "_brand_v_version_beliefs" USING btree ("_order");
  CREATE INDEX IF NOT EXISTS "_brand_v_version_beliefs_parent_id_idx" ON "_brand_v_version_beliefs" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE IF EXISTS "brand_beliefs" CASCADE;
  DROP TABLE IF EXISTS "_brand_v_version_beliefs" CASCADE;
  ALTER TABLE "leaders" DROP COLUMN IF EXISTS "story";
  ALTER TABLE "_leaders_v" DROP COLUMN IF EXISTS "version_story";
  ALTER TABLE "brand" DROP COLUMN IF EXISTS "beliefs_intro";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_beliefs_intro";`)
}
