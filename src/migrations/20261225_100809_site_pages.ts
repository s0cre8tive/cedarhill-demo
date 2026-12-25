import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "wording" ADD COLUMN IF NOT EXISTS "pages" jsonb;
  ALTER TABLE "_wording_v" ADD COLUMN IF NOT EXISTS "version_pages" jsonb;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "wording" DROP COLUMN IF EXISTS "pages";
  ALTER TABLE "_wording_v" DROP COLUMN IF EXISTS "version_pages";`)
}
