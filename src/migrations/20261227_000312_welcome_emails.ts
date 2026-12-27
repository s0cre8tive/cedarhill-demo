import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The welcome email series (its wording and on/off switch) and each guest's place in it.
// Safe to run twice: the preview and the live site share one database.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE IF NOT EXISTS "welcome_series" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"on" boolean DEFAULT false,
  	"subject1" varchar DEFAULT 'Thank you for reaching out to {church}',
  	"body1" varchar DEFAULT 'Hi {first},
  
  Thank you for getting in touch with {church}. A real person on our team has your note and will follow up with you soon.
  
  If you are planning a visit, here is when we gather:
  {times}
  
  We are glad you found us.',
  	"days2" numeric DEFAULT 3,
  	"subject2" varchar DEFAULT 'What to expect at {church}',
  	"body2" varchar DEFAULT 'Hi {first},
  
  A few things people ask before a first visit:
  
  - Come as you are. There is no dress code.
  - Look for the welcome team at the door. They will help with kids’ check-in and a seat.
  - A service runs a little over an hour.
  
  Plan your visit here and we will save you a seat: {visit}',
  	"days3" numeric DEFAULT 7,
  	"subject3" varchar DEFAULT 'A next step at {church}',
  	"body3" varchar DEFAULT 'Hi {first},
  
  We hope your week has been a good one. When you are ready for a next step, a small group or a serving team is the easiest way to get to know people.
  
  Reply to this email and tell us what you are interested in, and someone will help you find the right fit.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "media" ALTER COLUMN "spot" DROP DEFAULT;
  ALTER TABLE "inbox" ADD COLUMN IF NOT EXISTS "welcome_step" numeric DEFAULT 0;
  ALTER TABLE "inbox" ADD COLUMN IF NOT EXISTS "welcome_stop" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "welcome_series" DISABLE ROW LEVEL SECURITY;
  DROP TABLE IF EXISTS "welcome_series" CASCADE;
  ALTER TABLE "media" ALTER COLUMN "spot" SET DEFAULT 'library';
  ALTER TABLE "inbox" DROP COLUMN IF EXISTS "welcome_step";
  ALTER TABLE "inbox" DROP COLUMN IF EXISTS "welcome_stop";`)
}
