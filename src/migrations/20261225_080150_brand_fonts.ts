import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_brand_font_head" AS ENUM('playfair', 'fraunces', 'lora', 'merriweather', 'montserrat', 'poppins', 'oswald', 'raleway', 'archivo', 'bricolage', 'inter');
  CREATE TYPE "public"."enum_brand_font_body" AS ENUM('inter', 'dmsans', 'nunito', 'opensans', 'sourcesans', 'worksans', 'figtree', 'publicsans', 'lora', 'merriweather');
  CREATE TYPE "public"."enum__brand_v_version_font_head" AS ENUM('playfair', 'fraunces', 'lora', 'merriweather', 'montserrat', 'poppins', 'oswald', 'raleway', 'archivo', 'bricolage', 'inter');
  CREATE TYPE "public"."enum__brand_v_version_font_body" AS ENUM('inter', 'dmsans', 'nunito', 'opensans', 'sourcesans', 'worksans', 'figtree', 'publicsans', 'lora', 'merriweather');
  ALTER TABLE "brand" ADD COLUMN "font_head" "enum_brand_font_head";
  ALTER TABLE "brand" ADD COLUMN "font_body" "enum_brand_font_body";
  ALTER TABLE "_brand_v" ADD COLUMN "version_font_head" "enum__brand_v_version_font_head";
  ALTER TABLE "_brand_v" ADD COLUMN "version_font_body" "enum__brand_v_version_font_body";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" DROP COLUMN "font_head";
  ALTER TABLE "brand" DROP COLUMN "font_body";
  ALTER TABLE "_brand_v" DROP COLUMN "version_font_head";
  ALTER TABLE "_brand_v" DROP COLUMN "version_font_body";
  DROP TYPE "public"."enum_brand_font_head";
  DROP TYPE "public"."enum_brand_font_body";
  DROP TYPE "public"."enum__brand_v_version_font_head";
  DROP TYPE "public"."enum__brand_v_version_font_body";`)
}
