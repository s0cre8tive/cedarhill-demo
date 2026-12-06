import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_church_info_look" AS ENUM('cedar', 'lantern', 'meadow', 'summit', 'riverbend', 'daybreak', 'overflow', 'bloom', 'anthem');
  ALTER TABLE "church_info" ADD COLUMN "look" "enum_church_info_look" DEFAULT 'cedar';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "church_info" DROP COLUMN "look";
  DROP TYPE "public"."enum_church_info_look";`)
}
