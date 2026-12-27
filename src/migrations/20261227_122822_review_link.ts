import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_extras" ADD COLUMN IF NOT EXISTS "review_link" varchar;
  ALTER TABLE "_site_extras_v" ADD COLUMN IF NOT EXISTS "version_review_link" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_extras" DROP COLUMN IF EXISTS "review_link";
  ALTER TABLE "_site_extras_v" DROP COLUMN IF EXISTS "version_review_link";`)
}
