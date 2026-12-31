import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Photos and videos: a "social post" place, so a reel or story video from the planner can be kept in the library. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`ALTER TYPE "public"."enum_media_spot" ADD VALUE IF NOT EXISTS 'social'`))
}

export async function down(_: MigrateDownArgs): Promise<void> {
  // A value cannot be taken out of a list in Postgres without rebuilding it; leaving it in harms nothing.
}
