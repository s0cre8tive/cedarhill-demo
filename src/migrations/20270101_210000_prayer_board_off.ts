import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The prayer board is off unless a church switches it on (Veronica, Jan 1, 2027). The first version of the
// column was added switched on, on the database the preview shares with the live demo: this puts it right.
// It runs once, before any church has had the switch, so it cannot undo a church's own choice.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "site_extras" ALTER COLUMN "prayer_board" SET DEFAULT false;
  ALTER TABLE "_site_extras_v" ALTER COLUMN "version_prayer_board" SET DEFAULT false;
  UPDATE "site_extras" SET "prayer_board" = false;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "site_extras" ALTER COLUMN "prayer_board" SET DEFAULT true;
  ALTER TABLE "_site_extras_v" ALTER COLUMN "version_prayer_board" SET DEFAULT true;`)
}
