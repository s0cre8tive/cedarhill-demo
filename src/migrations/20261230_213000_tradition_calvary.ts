import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Calvary Chapel joins the list of traditions (Brand & Church Details). */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`ALTER TYPE "public"."enum_brand_tradition" ADD VALUE IF NOT EXISTS 'calvary'`))
  await db.execute(sql.raw(`ALTER TYPE "public"."enum__brand_v_version_tradition" ADD VALUE IF NOT EXISTS 'calvary'`))
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // A value cannot be taken out of a list of stored values; leaving it is harmless.
}
