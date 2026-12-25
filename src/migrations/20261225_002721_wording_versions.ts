import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum__events_v_version_approval" AS ENUM('live', 'pending');
  CREATE TYPE "public"."enum__church_info_v_version_look" AS ENUM('cedar', 'lantern', 'meadow', 'summit', 'riverbend', 'daybreak', 'overflow', 'bloom', 'anthem');
  CREATE TABLE "_events_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_date" timestamp(3) with time zone NOT NULL,
  	"version_time" varchar,
  	"version_location" varchar DEFAULT 'Cedar Hill Church',
  	"version_details" varchar,
  	"version_sign_up" boolean DEFAULT false,
  	"version_capacity" numeric,
  	"version_link" varchar,
  	"version_flyer_id" integer,
  	"version_approval" "enum__events_v_version_approval" DEFAULT 'live' NOT NULL,
  	"version_ministry_id" integer,
  	"version_submitted_by" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_ministries_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar NOT NULL,
  	"version_tagline" varchar,
  	"version_meets" varchar,
  	"version_about" varchar,
  	"version_photo_id" integer,
  	"version_leader_name" varchar,
  	"version_order" numeric DEFAULT 1,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_sermons_v_version_clips" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"at" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_sermons_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_preacher" varchar DEFAULT 'Pastor Renee Walker',
  	"version_date" timestamp(3) with time zone NOT NULL,
  	"version_video" varchar,
  	"version_scripture" varchar,
  	"version_series" varchar,
  	"version_summary" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_leaders_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar NOT NULL,
  	"version_title" varchar,
  	"version_photo_id" integer,
  	"version_bio" varchar,
  	"version_order" numeric DEFAULT 1,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_faqs_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_question" varchar NOT NULL,
  	"version_answer" varchar NOT NULL,
  	"version_order" numeric DEFAULT 1,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_stories_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_quote" varchar NOT NULL,
  	"version_name" varchar NOT NULL,
  	"version_detail" varchar,
  	"version_order" numeric DEFAULT 1,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_articles_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_summary" varchar NOT NULL,
  	"version_body" varchar,
  	"version_author" varchar,
  	"version_date" timestamp(3) with time zone NOT NULL,
  	"version_image_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_brand_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_setup_done" boolean DEFAULT false,
  	"version_name" varchar,
  	"version_short" varchar,
  	"version_town" varchar,
  	"version_logo_id" integer,
  	"version_logo_dark_id" integer,
  	"version_mark_id" integer,
  	"version_main" varchar,
  	"version_accent" varchar,
  	"version_headline1" varchar,
  	"version_headline2" varchar,
  	"version_lede" varchar,
  	"version_about_title" varchar,
  	"version_about" varchar,
  	"version_handle" varchar,
  	"version_notify_email" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_announcement_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_show" boolean DEFAULT false,
  	"version_message" varchar,
  	"version_link_text" varchar,
  	"version_link_url" varchar,
  	"version_hide_after" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_church_info_v_version_services" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"day" varchar,
  	"time" varchar NOT NULL,
  	"note" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_church_info_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_look" "enum__church_info_v_version_look" DEFAULT 'cedar',
  	"version_street" varchar,
  	"version_city_line" varchar,
  	"version_phone" varchar,
  	"version_email" varchar,
  	"version_giving_link" varchar,
  	"version_live_link" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_site_extras_v_version_posts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"caption" varchar,
  	"link" varchar,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_extras_v_version_areas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_extras_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_handle" varchar,
  	"version_instagram" varchar,
  	"version_facebook" varchar,
  	"version_youtube" varchar,
  	"version_tiktok" varchar,
  	"version_verse" varchar,
  	"version_verse_ref" varchar,
  	"version_verse_version" varchar,
  	"version_hashtag" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "wording" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"overrides" jsonb,
  	"edited_by" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_wording_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_overrides" jsonb,
  	"version_edited_by" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_parent_id_events_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_flyer_id_media_id_fk" FOREIGN KEY ("version_flyer_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_ministry_id_ministries_id_fk" FOREIGN KEY ("version_ministry_id") REFERENCES "public"."ministries"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ministries_v" ADD CONSTRAINT "_ministries_v_parent_id_ministries_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ministries"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ministries_v" ADD CONSTRAINT "_ministries_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_sermons_v_version_clips" ADD CONSTRAINT "_sermons_v_version_clips_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_sermons_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_sermons_v" ADD CONSTRAINT "_sermons_v_parent_id_sermons_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."sermons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_leaders_v" ADD CONSTRAINT "_leaders_v_parent_id_leaders_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."leaders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_leaders_v" ADD CONSTRAINT "_leaders_v_version_photo_id_media_id_fk" FOREIGN KEY ("version_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_faqs_v" ADD CONSTRAINT "_faqs_v_parent_id_faqs_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."faqs"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_stories_v" ADD CONSTRAINT "_stories_v_parent_id_stories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."stories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_parent_id_articles_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_image_id_media_id_fk" FOREIGN KEY ("version_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_brand_v" ADD CONSTRAINT "_brand_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_brand_v" ADD CONSTRAINT "_brand_v_version_logo_dark_id_media_id_fk" FOREIGN KEY ("version_logo_dark_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_brand_v" ADD CONSTRAINT "_brand_v_version_mark_id_media_id_fk" FOREIGN KEY ("version_mark_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_church_info_v_version_services" ADD CONSTRAINT "_church_info_v_version_services_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_church_info_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_extras_v_version_posts" ADD CONSTRAINT "_site_extras_v_version_posts_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_extras_v_version_posts" ADD CONSTRAINT "_site_extras_v_version_posts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_extras_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_extras_v_version_areas" ADD CONSTRAINT "_site_extras_v_version_areas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_extras_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "_events_v_parent_idx" ON "_events_v" USING btree ("parent_id");
  CREATE INDEX "_events_v_version_version_flyer_idx" ON "_events_v" USING btree ("version_flyer_id");
  CREATE INDEX "_events_v_version_version_ministry_idx" ON "_events_v" USING btree ("version_ministry_id");
  CREATE INDEX "_events_v_version_version_updated_at_idx" ON "_events_v" USING btree ("version_updated_at");
  CREATE INDEX "_events_v_version_version_created_at_idx" ON "_events_v" USING btree ("version_created_at");
  CREATE INDEX "_events_v_created_at_idx" ON "_events_v" USING btree ("created_at");
  CREATE INDEX "_events_v_updated_at_idx" ON "_events_v" USING btree ("updated_at");
  CREATE INDEX "_ministries_v_parent_idx" ON "_ministries_v" USING btree ("parent_id");
  CREATE INDEX "_ministries_v_version_version_photo_idx" ON "_ministries_v" USING btree ("version_photo_id");
  CREATE INDEX "_ministries_v_version_version_updated_at_idx" ON "_ministries_v" USING btree ("version_updated_at");
  CREATE INDEX "_ministries_v_version_version_created_at_idx" ON "_ministries_v" USING btree ("version_created_at");
  CREATE INDEX "_ministries_v_created_at_idx" ON "_ministries_v" USING btree ("created_at");
  CREATE INDEX "_ministries_v_updated_at_idx" ON "_ministries_v" USING btree ("updated_at");
  CREATE INDEX "_sermons_v_version_clips_order_idx" ON "_sermons_v_version_clips" USING btree ("_order");
  CREATE INDEX "_sermons_v_version_clips_parent_id_idx" ON "_sermons_v_version_clips" USING btree ("_parent_id");
  CREATE INDEX "_sermons_v_parent_idx" ON "_sermons_v" USING btree ("parent_id");
  CREATE INDEX "_sermons_v_version_version_updated_at_idx" ON "_sermons_v" USING btree ("version_updated_at");
  CREATE INDEX "_sermons_v_version_version_created_at_idx" ON "_sermons_v" USING btree ("version_created_at");
  CREATE INDEX "_sermons_v_created_at_idx" ON "_sermons_v" USING btree ("created_at");
  CREATE INDEX "_sermons_v_updated_at_idx" ON "_sermons_v" USING btree ("updated_at");
  CREATE INDEX "_leaders_v_parent_idx" ON "_leaders_v" USING btree ("parent_id");
  CREATE INDEX "_leaders_v_version_version_photo_idx" ON "_leaders_v" USING btree ("version_photo_id");
  CREATE INDEX "_leaders_v_version_version_updated_at_idx" ON "_leaders_v" USING btree ("version_updated_at");
  CREATE INDEX "_leaders_v_version_version_created_at_idx" ON "_leaders_v" USING btree ("version_created_at");
  CREATE INDEX "_leaders_v_created_at_idx" ON "_leaders_v" USING btree ("created_at");
  CREATE INDEX "_leaders_v_updated_at_idx" ON "_leaders_v" USING btree ("updated_at");
  CREATE INDEX "_faqs_v_parent_idx" ON "_faqs_v" USING btree ("parent_id");
  CREATE INDEX "_faqs_v_version_version_updated_at_idx" ON "_faqs_v" USING btree ("version_updated_at");
  CREATE INDEX "_faqs_v_version_version_created_at_idx" ON "_faqs_v" USING btree ("version_created_at");
  CREATE INDEX "_faqs_v_created_at_idx" ON "_faqs_v" USING btree ("created_at");
  CREATE INDEX "_faqs_v_updated_at_idx" ON "_faqs_v" USING btree ("updated_at");
  CREATE INDEX "_stories_v_parent_idx" ON "_stories_v" USING btree ("parent_id");
  CREATE INDEX "_stories_v_version_version_updated_at_idx" ON "_stories_v" USING btree ("version_updated_at");
  CREATE INDEX "_stories_v_version_version_created_at_idx" ON "_stories_v" USING btree ("version_created_at");
  CREATE INDEX "_stories_v_created_at_idx" ON "_stories_v" USING btree ("created_at");
  CREATE INDEX "_stories_v_updated_at_idx" ON "_stories_v" USING btree ("updated_at");
  CREATE INDEX "_articles_v_parent_idx" ON "_articles_v" USING btree ("parent_id");
  CREATE INDEX "_articles_v_version_version_image_idx" ON "_articles_v" USING btree ("version_image_id");
  CREATE INDEX "_articles_v_version_version_updated_at_idx" ON "_articles_v" USING btree ("version_updated_at");
  CREATE INDEX "_articles_v_version_version_created_at_idx" ON "_articles_v" USING btree ("version_created_at");
  CREATE INDEX "_articles_v_created_at_idx" ON "_articles_v" USING btree ("created_at");
  CREATE INDEX "_articles_v_updated_at_idx" ON "_articles_v" USING btree ("updated_at");
  CREATE INDEX "_brand_v_version_version_logo_idx" ON "_brand_v" USING btree ("version_logo_id");
  CREATE INDEX "_brand_v_version_version_logo_dark_idx" ON "_brand_v" USING btree ("version_logo_dark_id");
  CREATE INDEX "_brand_v_version_version_mark_idx" ON "_brand_v" USING btree ("version_mark_id");
  CREATE INDEX "_brand_v_created_at_idx" ON "_brand_v" USING btree ("created_at");
  CREATE INDEX "_brand_v_updated_at_idx" ON "_brand_v" USING btree ("updated_at");
  CREATE INDEX "_announcement_v_created_at_idx" ON "_announcement_v" USING btree ("created_at");
  CREATE INDEX "_announcement_v_updated_at_idx" ON "_announcement_v" USING btree ("updated_at");
  CREATE INDEX "_church_info_v_version_services_order_idx" ON "_church_info_v_version_services" USING btree ("_order");
  CREATE INDEX "_church_info_v_version_services_parent_id_idx" ON "_church_info_v_version_services" USING btree ("_parent_id");
  CREATE INDEX "_church_info_v_created_at_idx" ON "_church_info_v" USING btree ("created_at");
  CREATE INDEX "_church_info_v_updated_at_idx" ON "_church_info_v" USING btree ("updated_at");
  CREATE INDEX "_site_extras_v_version_posts_order_idx" ON "_site_extras_v_version_posts" USING btree ("_order");
  CREATE INDEX "_site_extras_v_version_posts_parent_id_idx" ON "_site_extras_v_version_posts" USING btree ("_parent_id");
  CREATE INDEX "_site_extras_v_version_posts_image_idx" ON "_site_extras_v_version_posts" USING btree ("image_id");
  CREATE INDEX "_site_extras_v_version_areas_order_idx" ON "_site_extras_v_version_areas" USING btree ("_order");
  CREATE INDEX "_site_extras_v_version_areas_parent_id_idx" ON "_site_extras_v_version_areas" USING btree ("_parent_id");
  CREATE INDEX "_site_extras_v_created_at_idx" ON "_site_extras_v" USING btree ("created_at");
  CREATE INDEX "_site_extras_v_updated_at_idx" ON "_site_extras_v" USING btree ("updated_at");
  CREATE INDEX "_wording_v_created_at_idx" ON "_wording_v" USING btree ("created_at");
  CREATE INDEX "_wording_v_updated_at_idx" ON "_wording_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "_events_v" CASCADE;
  DROP TABLE "_ministries_v" CASCADE;
  DROP TABLE "_sermons_v_version_clips" CASCADE;
  DROP TABLE "_sermons_v" CASCADE;
  DROP TABLE "_leaders_v" CASCADE;
  DROP TABLE "_faqs_v" CASCADE;
  DROP TABLE "_stories_v" CASCADE;
  DROP TABLE "_articles_v" CASCADE;
  DROP TABLE "_brand_v" CASCADE;
  DROP TABLE "_announcement_v" CASCADE;
  DROP TABLE "_church_info_v_version_services" CASCADE;
  DROP TABLE "_church_info_v" CASCADE;
  DROP TABLE "_site_extras_v_version_posts" CASCADE;
  DROP TABLE "_site_extras_v_version_areas" CASCADE;
  DROP TABLE "_site_extras_v" CASCADE;
  DROP TABLE "wording" CASCADE;
  DROP TABLE "_wording_v" CASCADE;
  DROP TYPE "public"."enum__events_v_version_approval";
  DROP TYPE "public"."enum__church_info_v_version_look";`)
}
