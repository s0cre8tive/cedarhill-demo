import type { Field } from 'payload'

/**
 * Online photo storage keeps one hidden note per file, saying where the file lives.
 * It is declared here so the database has the same shape whether storage is on or off;
 * without it, turning storage on asks the database for a column that is not there.
 */
export const storageKey: Field = {
  name: '_objectKey',
  type: 'text',
  admin: { hidden: true, readOnly: true, disableBulkEdit: true, disableListColumn: true, disableListFilter: true },
}
