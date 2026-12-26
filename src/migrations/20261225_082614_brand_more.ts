import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_brand_dash_font_head" AS ENUM('playfair', 'fraunces', 'lora', 'merriweather', 'montserrat', 'poppins', 'oswald', 'raleway', 'archivo', 'bricolage', 'inter');
  CREATE TYPE "public"."enum_brand_dash_font_body" AS ENUM('inter', 'dmsans', 'nunito', 'opensans', 'sourcesans', 'worksans', 'figtree', 'publicsans', 'lora', 'merriweather');
  CREATE TYPE "public"."enum__brand_v_version_dash_font_head" AS ENUM('playfair', 'fraunces', 'lora', 'merriweather', 'montserrat', 'poppins', 'oswald', 'raleway', 'archivo', 'bricolage', 'inter');
  CREATE TYPE "public"."enum__brand_v_version_dash_font_body" AS ENUM('inter', 'dmsans', 'nunito', 'opensans', 'sourcesans', 'worksans', 'figtree', 'publicsans', 'lora', 'merriweather');
  ALTER TABLE "brand" ADD COLUMN "bg" varchar;
  ALTER TABLE "brand" ADD COLUMN "ink" varchar;
  ALTER TABLE "brand" ADD COLUMN "dark" varchar;
  ALTER TABLE "brand" ADD COLUMN "dash_name" varchar;
  ALTER TABLE "brand" ADD COLUMN "dash_main" varchar;
  ALTER TABLE "brand" ADD COLUMN "dash_accent" varchar;
  ALTER TABLE "brand" ADD COLUMN "dash_font_head" "enum_brand_dash_font_head";
  ALTER TABLE "brand" ADD COLUMN "dash_font_body" "enum_brand_dash_font_body";
  ALTER TABLE "brand" ADD COLUMN "online_only" boolean DEFAULT false;
  ALTER TABLE "_brand_v" ADD COLUMN "version_bg" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN "version_ink" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN "version_dark" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN "version_dash_name" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN "version_dash_main" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN "version_dash_accent" varchar;
  ALTER TABLE "_brand_v" ADD COLUMN "version_dash_font_head" "enum__brand_v_version_dash_font_head";
  ALTER TABLE "_brand_v" ADD COLUMN "version_dash_font_body" "enum__brand_v_version_dash_font_body";
  ALTER TABLE "_brand_v" ADD COLUMN "version_online_only" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "brand" DROP COLUMN "bg";
  ALTER TABLE "brand" DROP COLUMN "ink";
  ALTER TABLE "brand" DROP COLUMN "dark";
  ALTER TABLE "brand" DROP COLUMN "dash_name";
  ALTER TABLE "brand" DROP COLUMN "dash_main";
  ALTER TABLE "brand" DROP COLUMN "dash_accent";
  ALTER TABLE "brand" DROP COLUMN "dash_font_head";
  ALTER TABLE "brand" DROP COLUMN "dash_font_body";
  ALTER TABLE "brand" DROP COLUMN "online_only";
  ALTER TABLE "_brand_v" DROP COLUMN "version_bg";
  ALTER TABLE "_brand_v" DROP COLUMN "version_ink";
  ALTER TABLE "_brand_v" DROP COLUMN "version_dark";
  ALTER TABLE "_brand_v" DROP COLUMN "version_dash_name";
  ALTER TABLE "_brand_v" DROP COLUMN "version_dash_main";
  ALTER TABLE "_brand_v" DROP COLUMN "version_dash_accent";
  ALTER TABLE "_brand_v" DROP COLUMN "version_dash_font_head";
  ALTER TABLE "_brand_v" DROP COLUMN "version_dash_font_body";
  ALTER TABLE "_brand_v" DROP COLUMN "version_online_only";
  DROP TYPE "public"."enum_brand_dash_font_head";
  DROP TYPE "public"."enum_brand_dash_font_body";
  DROP TYPE "public"."enum__brand_v_version_dash_font_head";
  DROP TYPE "public"."enum__brand_v_version_dash_font_body";`)
}
