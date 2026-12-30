import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

const KEYS = `'nondenom', 'evangelical', 'baptist', 'methodist', 'ame', 'holiness', 'pentecostal', 'cogic', 'lutheran', 'presbyterian', 'congregational', 'episcopal', 'catholic', 'orthodox', 'adventist', 'seventhday', 'churchofchrist', 'disciples', 'anabaptist', 'friends', 'salvation', 'messianic', 'other'`

/**
 * ('messianic' stays in the stored list of values so this file matches databases it already ran on; it is no longer offered.)
 */
/** The church's tradition (Brand & Church Details): sets its worship day and the words its site and back office start with. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql.raw(`
  DO $$ BEGIN CREATE TYPE "public"."enum_brand_tradition" AS ENUM(${KEYS}); EXCEPTION WHEN duplicate_object THEN null; END $$;
  DO $$ BEGIN CREATE TYPE "public"."enum__brand_v_version_tradition" AS ENUM(${KEYS}); EXCEPTION WHEN duplicate_object THEN null; END $$;
  ALTER TABLE "brand" ADD COLUMN IF NOT EXISTS "tradition" "enum_brand_tradition" DEFAULT 'nondenom';
  ALTER TABLE "_brand_v" ADD COLUMN IF NOT EXISTS "version_tradition" "enum__brand_v_version_tradition" DEFAULT 'nondenom';`))
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql.raw(`
  ALTER TABLE "brand" DROP COLUMN IF EXISTS "tradition";
  ALTER TABLE "_brand_v" DROP COLUMN IF EXISTS "version_tradition";
  DROP TYPE IF EXISTS "public"."enum_brand_tradition";
  DROP TYPE IF EXISTS "public"."enum__brand_v_version_tradition";`))
}
