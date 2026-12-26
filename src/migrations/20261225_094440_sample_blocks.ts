import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "sample" boolean;
  ALTER TABLE "_events_v" ADD COLUMN IF NOT EXISTS "version_sample" boolean;
  ALTER TABLE "ministries" ADD COLUMN IF NOT EXISTS "sample" boolean;
  ALTER TABLE "_ministries_v" ADD COLUMN IF NOT EXISTS "version_sample" boolean;
  ALTER TABLE "sermons" ADD COLUMN IF NOT EXISTS "sample" boolean;
  ALTER TABLE "_sermons_v" ADD COLUMN IF NOT EXISTS "version_sample" boolean;
  ALTER TABLE "leaders" ADD COLUMN IF NOT EXISTS "sample" boolean;
  ALTER TABLE "_leaders_v" ADD COLUMN IF NOT EXISTS "version_sample" boolean;
  ALTER TABLE "faqs" ADD COLUMN IF NOT EXISTS "sample" boolean;
  ALTER TABLE "_faqs_v" ADD COLUMN IF NOT EXISTS "version_sample" boolean;
  ALTER TABLE "stories" ADD COLUMN IF NOT EXISTS "sample" boolean;
  ALTER TABLE "_stories_v" ADD COLUMN IF NOT EXISTS "version_sample" boolean;
  ALTER TABLE "articles" ADD COLUMN IF NOT EXISTS "sample" boolean;
  ALTER TABLE "_articles_v" ADD COLUMN IF NOT EXISTS "version_sample" boolean;
  ALTER TABLE "clips" ADD COLUMN IF NOT EXISTS "sample" boolean;
  ALTER TABLE "wording" ADD COLUMN IF NOT EXISTS "blocks" jsonb;
  ALTER TABLE "_wording_v" ADD COLUMN IF NOT EXISTS "version_blocks" jsonb;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events" DROP COLUMN IF EXISTS "sample";
  ALTER TABLE "_events_v" DROP COLUMN IF EXISTS "version_sample";
  ALTER TABLE "ministries" DROP COLUMN IF EXISTS "sample";
  ALTER TABLE "_ministries_v" DROP COLUMN IF EXISTS "version_sample";
  ALTER TABLE "sermons" DROP COLUMN IF EXISTS "sample";
  ALTER TABLE "_sermons_v" DROP COLUMN IF EXISTS "version_sample";
  ALTER TABLE "leaders" DROP COLUMN IF EXISTS "sample";
  ALTER TABLE "_leaders_v" DROP COLUMN IF EXISTS "version_sample";
  ALTER TABLE "faqs" DROP COLUMN IF EXISTS "sample";
  ALTER TABLE "_faqs_v" DROP COLUMN IF EXISTS "version_sample";
  ALTER TABLE "stories" DROP COLUMN IF EXISTS "sample";
  ALTER TABLE "_stories_v" DROP COLUMN IF EXISTS "version_sample";
  ALTER TABLE "articles" DROP COLUMN IF EXISTS "sample";
  ALTER TABLE "_articles_v" DROP COLUMN IF EXISTS "version_sample";
  ALTER TABLE "clips" DROP COLUMN IF EXISTS "sample";
  ALTER TABLE "wording" DROP COLUMN IF EXISTS "blocks";
  ALTER TABLE "_wording_v" DROP COLUMN IF EXISTS "version_blocks";`)
}
