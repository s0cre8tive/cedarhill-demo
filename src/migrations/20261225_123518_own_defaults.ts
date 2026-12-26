import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events" ALTER COLUMN "location" DROP DEFAULT;
  ALTER TABLE "_events_v" ALTER COLUMN "version_location" DROP DEFAULT;
  ALTER TABLE "sermons" ALTER COLUMN "preacher" DROP DEFAULT;
  ALTER TABLE "_sermons_v" ALTER COLUMN "version_preacher" DROP DEFAULT;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events" ALTER COLUMN "location" SET DEFAULT 'Cedar Hill Church';
  ALTER TABLE "_events_v" ALTER COLUMN "version_location" SET DEFAULT 'Cedar Hill Church';
  ALTER TABLE "sermons" ALTER COLUMN "preacher" SET DEFAULT 'Pastor Renee Walker';
  ALTER TABLE "_sermons_v" ALTER COLUMN "version_preacher" SET DEFAULT 'Pastor Renee Walker';`)
}
