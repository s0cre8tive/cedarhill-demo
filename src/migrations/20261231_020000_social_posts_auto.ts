import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Social post planner: posts that go out by themselves (a "scheduled" status, and what the posting service was asked to do). */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`ALTER TYPE "public"."enum_social_posts_status" ADD VALUE IF NOT EXISTS 'scheduled'`))
  await db.execute(sql`
  ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "service_note" varchar;
  ALTER TABLE "social_posts" ADD COLUMN IF NOT EXISTS "service_id" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "social_posts" DROP COLUMN IF EXISTS "service_note";
  ALTER TABLE "social_posts" DROP COLUMN IF EXISTS "service_id";`)
}
