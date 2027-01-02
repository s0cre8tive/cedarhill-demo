import type { CollectionConfig } from 'payload'
import { isStaff, hiddenForLeaders } from '../access'
import { aiHelp } from './aiHelp'

/**
 * The Spanish for wording a church's staff typed themselves (an event, a sermon, a ministry, the About text).
 * The site writes each piece once, the first time it is needed, and keeps it here. Staff can correct any of them;
 * a corrected piece is never written over. See lib/spanish.ts.
 */
export const Translations: CollectionConfig = {
  slug: 'translations',
  labels: { singular: 'Spanish wording', plural: 'Spanish wording' },
  admin: {
    hideAPIURL: true,
    group: 'Website',
    useAsTitle: 'source',
    defaultColumns: ['source', 'es', 'edited', 'updatedAt'],
    description:
      'What visitors read when they switch the site to Español. The site writes the Spanish for you each time you add or change something. Open any line to correct it. Your corrections are kept.',
    hidden: hiddenForLeaders,
  },
  defaultSort: '-updatedAt',
  // Lines are added by the site itself, never by hand.
  access: { read: isStaff, create: () => false, update: isStaff, delete: isStaff },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, operation, req }) => {
        // A person changed the Spanish: mark it so the site never writes over it.
        if (operation === 'update' && req.user && data?.es !== undefined && data.es !== originalDoc?.es) data.edited = true
        return data
      },
    ],
    afterChange: [
      async () => {
        const { forgetSavedSpanish } = await import('../lib/spanish')
        forgetSavedSpanish()
      },
    ],
  },
  fields: [
    { name: 'source', label: 'English (as written on the site)', type: 'textarea', required: true, admin: { readOnly: true } },
    { name: 'es', label: 'Spanish', type: 'textarea', required: true, admin: { description: 'Change this if the Spanish reads wrong. It shows on the site within a minute of saving.', components: aiHelp('spanish', 'es') } },
    { name: 'edited', label: 'Corrected by staff', type: 'checkbox', defaultValue: false, admin: { readOnly: true, position: 'sidebar' } },
    // Finds a line by its English text.
    { name: 'hash', type: 'text', required: true, unique: true, index: true, admin: { hidden: true } },
  ],
}
