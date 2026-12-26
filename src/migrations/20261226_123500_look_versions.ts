import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The saved-history copy of Service Times & Contact did not know the Hearth, Renew and Mosaic designs,
// so saving the setup with one of them picked failed. Safe to run twice.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  for (const look of ['hearth', 'renew', 'mosaic']) {
    await db.execute(sql.raw(`ALTER TYPE "public"."enum__church_info_v_version_look" ADD VALUE IF NOT EXISTS '${look}'`))
    await db.execute(sql.raw(`ALTER TYPE "public"."enum_church_info_look" ADD VALUE IF NOT EXISTS '${look}'`))
  }
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // Postgres cannot take a value out of a list once added; leaving them in harms nothing.
}
