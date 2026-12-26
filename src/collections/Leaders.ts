import type { CollectionConfig } from 'payload'
import { aiHelp } from './aiHelp'
import { anyone, isStaff, hiddenForLeaders } from '../access'
import { logCollection } from '../lib/changeLog'
import { markSample, sampleField } from './sample'

export const Leaders: CollectionConfig = {
  slug: 'leaders',
  // Earlier saves of each item are kept, so a change can be undone (the Versions tab).
  versions: { maxPerDoc: 15 },
  labels: { singular: 'Leader', plural: 'Leaders' },
  admin: {
    hideAPIURL: true,
    group: 'Website',
    useAsTitle: 'name',
    defaultColumns: ['name', 'title', 'order'],
    description: 'Shown in "Meet our pastors" on the homepage. No photo? A monogram shows instead.',
    hidden: hiddenForLeaders,
  },
  defaultSort: 'order',
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: { beforeChange: [markSample], ...logCollection({ area: 'Leaders', slug: 'leaders', title: (d) => String(d.name ?? '') }) },
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'title', label: 'Title', type: 'text', admin: { placeholder: 'e.g. Lead Pastor' } },
    { name: 'photo', label: 'Portrait', type: 'upload', relationTo: 'media' },
    { name: 'bio', label: 'Short bio', type: 'textarea', admin: { components: aiHelp('bio', 'bio'), description: 'Two or three sentences.' } },
    { name: 'story', label: 'Longer story (optional)', type: 'textarea', admin: { rows: 6, description: 'A fuller bio for the “Our pastors and what we believe” page: where they come from, family, how they came to this church. Leave a blank line between paragraphs.' } },
    {
      name: 'order',
      label: 'Order on the page',
      type: 'number',
      defaultValue: 1,
      admin: { position: 'sidebar', description: '1 shows first.' },
    },
    sampleField,
  ],
}
