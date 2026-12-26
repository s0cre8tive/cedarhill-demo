import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_media_spot" ADD VALUE IF NOT EXISTS 'heroVideo';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "media" ALTER COLUMN "spot" SET DATA TYPE text;
  ALTER TABLE "media" ALTER COLUMN "spot" SET DEFAULT 'library'::text;
  DROP TYPE "public"."enum_media_spot";
  CREATE TYPE "public"."enum_media_spot" AS ENUM('library', 'hero', 'gallery', 'visit', 'sermon');
  ALTER TABLE "media" ALTER COLUMN "spot" SET DEFAULT 'library'::"public"."enum_media_spot";
  ALTER TABLE "media" ALTER COLUMN "spot" SET DATA TYPE "public"."enum_media_spot" USING "spot"::"public"."enum_media_spot";`)
}
