import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The prayer board (inbox + the church's switch), "How did you hear about this?" on event sign-ups, and what a
// ministry sends people who say they are interested. Safe to run twice: the preview and the live site share one database.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "inbox" ADD COLUMN IF NOT EXISTS "board" boolean DEFAULT false;
  ALTER TABLE "inbox" ADD COLUMN IF NOT EXISTS "board_ok" boolean DEFAULT false;
  ALTER TABLE "inbox" ADD COLUMN IF NOT EXISTS "board_name" varchar;
  ALTER TABLE "inbox" ADD COLUMN IF NOT EXISTS "board_text" varchar;
  ALTER TABLE "inbox" ADD COLUMN IF NOT EXISTS "prayed" numeric DEFAULT 0;
  ALTER TABLE "site_extras" ADD COLUMN IF NOT EXISTS "prayer_board" boolean DEFAULT false;
  ALTER TABLE "_site_extras_v" ADD COLUMN IF NOT EXISTS "version_prayer_board" boolean DEFAULT false;
  ALTER TABLE "signups" ADD COLUMN IF NOT EXISTS "heard" varchar;
  ALTER TABLE "ministries" ADD COLUMN IF NOT EXISTS "requirements" varchar;
  ALTER TABLE "ministries" ADD COLUMN IF NOT EXISTS "next_meeting" timestamp(3) with time zone;
  ALTER TABLE "ministries" ADD COLUMN IF NOT EXISTS "next_meeting_time" varchar;
  ALTER TABLE "ministries" ADD COLUMN IF NOT EXISTS "next_meeting_place" varchar;
  ALTER TABLE "_ministries_v" ADD COLUMN IF NOT EXISTS "version_requirements" varchar;
  ALTER TABLE "_ministries_v" ADD COLUMN IF NOT EXISTS "version_next_meeting" timestamp(3) with time zone;
  ALTER TABLE "_ministries_v" ADD COLUMN IF NOT EXISTS "version_next_meeting_time" varchar;
  ALTER TABLE "_ministries_v" ADD COLUMN IF NOT EXISTS "version_next_meeting_place" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "inbox" DROP COLUMN IF EXISTS "board";
  ALTER TABLE "inbox" DROP COLUMN IF EXISTS "board_ok";
  ALTER TABLE "inbox" DROP COLUMN IF EXISTS "board_name";
  ALTER TABLE "inbox" DROP COLUMN IF EXISTS "board_text";
  ALTER TABLE "inbox" DROP COLUMN IF EXISTS "prayed";
  ALTER TABLE "site_extras" DROP COLUMN IF EXISTS "prayer_board";
  ALTER TABLE "_site_extras_v" DROP COLUMN IF EXISTS "version_prayer_board";
  ALTER TABLE "signups" DROP COLUMN IF EXISTS "heard";
  ALTER TABLE "ministries" DROP COLUMN IF EXISTS "requirements";
  ALTER TABLE "ministries" DROP COLUMN IF EXISTS "next_meeting";
  ALTER TABLE "ministries" DROP COLUMN IF EXISTS "next_meeting_time";
  ALTER TABLE "ministries" DROP COLUMN IF EXISTS "next_meeting_place";
  ALTER TABLE "_ministries_v" DROP COLUMN IF EXISTS "version_requirements";
  ALTER TABLE "_ministries_v" DROP COLUMN IF EXISTS "version_next_meeting";
  ALTER TABLE "_ministries_v" DROP COLUMN IF EXISTS "version_next_meeting_time";
  ALTER TABLE "_ministries_v" DROP COLUMN IF EXISTS "version_next_meeting_place";`)
}
