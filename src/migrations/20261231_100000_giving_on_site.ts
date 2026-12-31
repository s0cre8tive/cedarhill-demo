import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// "Keep giving on our website": Give buttons open the church's own Give page (Embark and Cathedral).
// Safe to run twice: the preview and the live site share one database.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "church_info" ADD COLUMN IF NOT EXISTS "giving_on_site" boolean DEFAULT false;
  ALTER TABLE "_church_info_v" ADD COLUMN IF NOT EXISTS "version_giving_on_site" boolean DEFAULT false;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "church_info" DROP COLUMN IF EXISTS "giving_on_site";
  ALTER TABLE "_church_info_v" DROP COLUMN IF EXISTS "version_giving_on_site";`)
}
