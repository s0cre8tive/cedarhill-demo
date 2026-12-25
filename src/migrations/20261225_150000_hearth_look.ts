import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Adds the Hearth design to the list a church can pick from. Safe to run twice. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_church_info_look" ADD VALUE IF NOT EXISTS 'hearth' BEFORE 'summit';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "church_info" SET "look" = 'cedar' WHERE "look" = 'hearth';`)
}
