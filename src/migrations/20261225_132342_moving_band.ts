import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "moving_band" boolean DEFAULT true;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_moving_band" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" DROP COLUMN "moving_band";
  ALTER TABLE "_brand_v" DROP COLUMN "version_moving_band";`)
}
