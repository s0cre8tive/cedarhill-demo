import type { CollectionBeforeChangeHook, Field, Where } from 'payload'

/**
 * Starter content is marked as a sample when Kingdom Kit creates it. The mark comes off the first time
 * staff save the record, and anything staff add never has it. A church's own site leaves samples out,
 * so a new church never shows another church's pastors, events or sermons (Veronica, Dec 25, 2026).
 */
export const sampleField: Field = {
  name: 'sample',
  type: 'checkbox',
  admin: { hidden: true, readOnly: true, disableBulkEdit: true, disableListColumn: true, disableListFilter: true },
}

/** Starter content is written with `skipLog` in its context; every staff save is not. */
export const markSample: CollectionBeforeChangeHook = ({ data, req, operation }) => {
  if (req.context?.skipLog) {
    if (operation === 'create' && data.sample == null) data.sample = true
  } else data.sample = false
  return data
}

/**
 * Only the church's own records. A record with no mark at all (written before the mark existed, or by an
 * older build's nightly reset) is told apart by its starter name.
 */
export const ownOnly = (field: string, starterNames: readonly string[]): Where => ({
  or: [{ sample: { equals: false } }, { and: [{ sample: { exists: false } }, { [field]: { not_in: [...starterNames] } }] }],
})
