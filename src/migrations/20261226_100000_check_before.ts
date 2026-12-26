import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The head start: the church's old website address and its website-check results, before and after.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "old_site" varchar;
  ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "check_before" jsonb;
  ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "check_after" jsonb;
  ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "analytics_id" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_analytics_id" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_old_site" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_check_before" jsonb;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_check_after" jsonb;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" DROP COLUMN IF EXISTS "old_site";
  ALTER TABLE "brand" DROP COLUMN IF EXISTS "check_before";
  ALTER TABLE "brand" DROP COLUMN IF EXISTS "check_after";
  ALTER TABLE "brand" DROP COLUMN IF EXISTS "analytics_id";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_analytics_id";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_old_site";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_check_before";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_check_after";`)
}
