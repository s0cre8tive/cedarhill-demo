import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "wording" ADD COLUMN IF NOT EXISTS "sections" jsonb;
  ALTER TABLE "_wording_v" ADD COLUMN IF NOT EXISTS "version_sections" jsonb;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "wording" DROP COLUMN "sections";
  ALTER TABLE "_wording_v" DROP COLUMN "version_sections";`)
}
