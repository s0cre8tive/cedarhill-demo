import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The publish switch: a church's site is a private draft until staff publish it.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "published" boolean DEFAULT false;
  ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "published_at" timestamp(3) with time zone;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_published" boolean DEFAULT false;
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_published_at" timestamp(3) with time zone;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" DROP COLUMN IF EXISTS "published";
  ALTER TABLE "brand" DROP COLUMN IF EXISTS "published_at";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_published";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_published_at";`)
}
