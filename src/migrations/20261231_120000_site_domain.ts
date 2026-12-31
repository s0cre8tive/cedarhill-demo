import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// "Your website address": the church's own domain and whether it is live, kept in Brand.
// Safe to run twice: the preview and the live site share one database.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "site_domain" varchar;
  ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "site_domain_live" boolean DEFAULT false;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_site_domain" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_site_domain_live" boolean DEFAULT false;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "brand" DROP COLUMN IF EXISTS "site_domain";
  ALTER TABLE "brand" DROP COLUMN IF EXISTS "site_domain_live";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_site_domain";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_site_domain_live";`)
}
