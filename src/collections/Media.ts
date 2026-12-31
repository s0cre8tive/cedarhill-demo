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
  { label: 'Homepage header video (Growth and Embark; newest one plays)', value: 'heroVideo' },
  { label: 'A social post (added from the social post planner)', value: 'social' },
] as const

/** The largest header video a church can upload through the setup: about 30 seconds of ordinary footage. */
export const HEADER_VIDEO_MAX = 30 * 1024 * 1024
/** The largest clip for a header that plays several clips in turn (Daybreak, Bloom, Overflow). */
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
      // A video is only ever for the homepage header, and it has to stay small enough to load quickly on a phone.
      // Two spots take one: "Homepage header" (designs that play several clips) and "Homepage header video" (one clip behind the header).
      ({ data, originalDoc }) => {
        const mime = String(data?.mimeType ?? originalDoc?.mimeType ?? '')
        const where = data?.spot ?? originalDoc?.spot
        if (!mime.startsWith('video/')) {
          if (where === 'heroVideo' && mime) throw new APIError('The header video has to be an MP4 or WebM video.', 400, undefined, true)
          return data
        }
        const size = Number(data?.filesize ?? originalDoc?.filesize ?? 0)
        if (where === 'heroVideo') {
          if (size > HEADER_VIDEO_MAX) throw new APIError('That video is over 30 MB. Use a shorter clip (about 30 seconds) or export it smaller.', 400, undefined, true)
          return data
        }
        // A reel or a story video for the social post planner. It never shows on the website.
        if (where === 'social') {
          if (size > 100 * 1024 * 1024) throw new APIError('That video is over 100 MB. Use a shorter clip or export it smaller.', 400, undefined, true)
          return data
        }
        if (where !== 'hero') throw new APIError('Videos can only be used in the homepage header. Choose “Homepage header” or “Homepage header video” for this clip. For other videos, paste a YouTube or Vimeo link.', 400, undefined, true)
        if (size > MAX_CLIP_BYTES) throw new APIError('That clip is too big. Keep header clips under 40 MB (about 10 seconds is plenty).', 400, undefined, true)
        return data
      },
    ],
  },
  upload: {
    // Photos anywhere; MP4 and WebM clips for the homepage header (the two kinds every current browser plays).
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
      // "Add a photo" on the Photos screen opens this form with the place already chosen.
      defaultValue: ({ req }: { req?: { searchParams?: URLSearchParams; query?: Record<string, unknown> } }) => {
        const asked = req?.searchParams?.get?.('spot') ?? (typeof req?.query?.spot === 'string' ? req.query.spot : '')
        return PHOTO_SPOTS.some((s) => s.value === asked) ? asked : 'library'
      },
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
