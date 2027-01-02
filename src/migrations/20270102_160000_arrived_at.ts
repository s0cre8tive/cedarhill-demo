import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The welcome desk code: when a guest who planned a visit was marked as arrived.
// Safe to run twice: the preview and the live site share one database.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "inbox" ADD COLUMN IF NOT EXISTS "arrived_at" timestamp(3) with time zone;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`ALTER TABLE "inbox" DROP COLUMN IF EXISTS "arrived_at";`)
}
