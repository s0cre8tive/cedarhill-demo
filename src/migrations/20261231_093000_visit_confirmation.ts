import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The Plan a Visit confirmation email: its wording and the welcome-team switch.
// Safe to run twice: the preview and the live site share one database.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "welcome_series" ADD COLUMN IF NOT EXISTS "visit_on" boolean DEFAULT true;
  ALTER TABLE "welcome_series" ADD COLUMN IF NOT EXISTS "visit_subject" varchar DEFAULT 'We are saving you a seat at {church}';
  ALTER TABLE "welcome_series" ADD COLUMN IF NOT EXISTS "visit_arrive" varchar DEFAULT 'Come about 15 minutes early so there is time to find a seat.';
  ALTER TABLE "welcome_series" ADD COLUMN IF NOT EXISTS "visit_parking" varchar;
  ALTER TABLE "welcome_series" ADD COLUMN IF NOT EXISTS "has_welcome_team" boolean DEFAULT false;
  ALTER TABLE "welcome_series" ADD COLUMN IF NOT EXISTS "visit_desk" varchar DEFAULT 'the welcome desk in the lobby';
  ALTER TABLE "welcome_series" ADD COLUMN IF NOT EXISTS "visit_kids" varchar DEFAULT 'Our children’s team will check your children in and show you where they will be.';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "welcome_series" DROP COLUMN IF EXISTS "visit_on";
  ALTER TABLE "welcome_series" DROP COLUMN IF EXISTS "visit_subject";
  ALTER TABLE "welcome_series" DROP COLUMN IF EXISTS "visit_arrive";
  ALTER TABLE "welcome_series" DROP COLUMN IF EXISTS "visit_parking";
  ALTER TABLE "welcome_series" DROP COLUMN IF EXISTS "has_welcome_team";
  ALTER TABLE "welcome_series" DROP COLUMN IF EXISTS "visit_desk";
  ALTER TABLE "welcome_series" DROP COLUMN IF EXISTS "visit_kids";`)
}
