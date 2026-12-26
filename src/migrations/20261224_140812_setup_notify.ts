import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// One new setting on Brand & Church Details: the email that website messages are also sent to.
// Written by hand: the generated version repeated the brand table from an earlier migration, because the
// two were made on separate branches.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "notify_email" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" DROP COLUMN IF EXISTS "notify_email";`)
}
