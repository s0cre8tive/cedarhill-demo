import { APIError, type CollectionConfig } from 'payload'
import { storageKey } from './storageKey'
import { anyone, isLoggedIn, isStaff, hiddenForVolunteers } from '../access'
import { logCollection } from '../lib/changeLog'

export const PHOTO_SPOTS = [
  { label: 'Just storing it (ministry, event or leader photo)', value: 'library' },
  { label: 'Homepage header (newest 3 photos show; a design with a video header plays the newest 5 photos or clips)', value: 'hero' },
  { label: 'Homepage photo strip (newest 3 show)', value: 'gallery' },
  { label: '“Plan your visit” section', value: 'visit' },
  { label: 'Sermon artwork (when there’s no video thumbnail)', value: 'sermon' },
] as const

const MAX_CLIP_BYTES = 40 * 1024 * 1024

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Photo', plural: 'Photos' },
  admin: {
    hideAPIURL: true,
    group: 'Website',
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'spot', 'updatedAt'],
    hidden: hiddenForVolunteers,
    description:
      'Upload a photo and choose where it should show. The newest photo for each spot is the one people see. A design with a video header (Daybreak) also plays short video clips: upload an MP4 or WebM and choose “Homepage header”.',
  },
  access: {
    read: anyone,
    // Ministry leaders can upload photos for their events; staff manage the rest.
    create: isLoggedIn,
    update: isStaff,
    delete: isStaff,
  },
  hooks: {
    ...logCollection({
      area: 'Photos',
      slug: 'media',
      title: (d) => String(d.alt || d.filename || 'Photo'),
    }),
    beforeValidate: [
      // Video clips are for the homepage header only, and are kept small so the page still loads fast on a phone.
      ({ data, originalDoc }) => {
        const mime = String(data?.mimeType ?? originalDoc?.mimeType ?? '')
        if (!mime.startsWith('video/')) return data
        const where = data?.spot ?? originalDoc?.spot
        if (where !== 'hero') throw new APIError('Video clips can only go in the homepage header. Choose “Homepage header” for this clip.', 400, undefined, true)
        const size = Number(data?.filesize ?? originalDoc?.filesize ?? 0)
        if (size > MAX_CLIP_BYTES) throw new APIError('That clip is too big. Keep header clips under 40 MB (about 10 seconds is plenty).', 400, undefined, true)
        return data
      },
    ],
  },
  upload: {
    // Photos anywhere; MP4 and WebM clips for a video header (the two kinds every current browser plays).
    mimeTypes: ['image/*', 'video/mp4', 'video/webm'],
    imageSizes: [
      { name: 'card', width: 900 },
      { name: 'large', width: 2000 },
    ],
    adminThumbnail: 'card',
  },
  fields: [
    {
      name: 'alt',
      label: 'Describe the photo or clip',
      type: 'text',
      required: true,
      admin: {
        description:
          'One short sentence, e.g. "Volunteers packing groceries at the Saturday pantry." This helps people who use screen readers.',
      },
    },
    {
      name: 'spot',
      label: 'Where should this photo show?',
      type: 'select',
      required: true,
      defaultValue: 'library',
      options: PHOTO_SPOTS.map((s) => ({ label: s.label, value: s.value })),
      admin: { isClearable: false },
    },
    {
      name: 'caption',
      label: 'Caption (optional)',
      type: 'text',
      admin: {
        description: 'Shown on photo strip photos.',
        condition: (data) => data?.spot === 'gallery',
      },
    },
    {
      name: 'credit',
      label: 'Photo credit (optional)',
      type: 'text',
      admin: { description: 'e.g. "Photo: Jane Doe / Unsplash"', position: 'sidebar' },
    },
    storageKey,
  ],
}
