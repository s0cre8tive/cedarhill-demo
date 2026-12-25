import type { GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { anyone, isStaff, hiddenForLeaders } from '../access'
import { isHex } from '../churches/color'
import { logGlobal } from '../lib/changeLog'
import { pinnedPackage } from '../lib/packageView'
import { BODY_FONTS, HEADING_FONTS, fontOptions } from '../churches/fonts'

export const MINE_COOKIE = 'kk_mine'

const hex = (v: unknown) => !v || isHex(v) || 'Use a six-digit color code, like #5B3FD9.'

/**
 * Demo only. The demo normally shows the twelve sample churches. When a visitor finishes the setup here,
 * a cookie switches their own view to the church they just set up, so they see their answers on the site.
 */
const showMine: GlobalAfterChangeHook = async ({ doc }) => {
  if (pinnedPackage() || !doc?.setupDone) return doc
  try {
    const { cookies } = await import('next/headers')
    ;(await cookies()).set(MINE_COOKIE, '1', { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' })
  } catch {
    // Saved outside a browser request (the nightly reset).
  }
  return doc
}

/**
 * The answers a church gives at setup: name, logo, colors, headline and About. They drive every page,
 * form, email heading and this dashboard. The setup questionnaire (/admin/setup) fills this in at first
 * sign-in, and staff can change any of it here afterwards. Service times, address, phone and the giving
 * link live in Service Times & Contact; pastors live in Leaders.
 */
export const Brand: GlobalConfig = {
  slug: 'brand',
  // Every save is kept, so staff can compare with an earlier one and bring it back (the Versions tab).
  versions: { max: 30 },
  label: 'Brand & Church Details',
  admin: {
    hideAPIURL: true,
    group: 'Website',
    hidden: hiddenForLeaders,
    description: 'Your name, logo and colors. Change them here and the whole website and this dashboard update. Prefer to be walked through it? Open the setup at /admin/setup.',
  },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: [...logGlobal('Brand & church details', 'brand'), showMine] },
  fields: [
    { name: 'setupDone', label: 'Setup finished', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar', description: 'Ticked when the setup questionnaire has been completed.' } },
    {
      type: 'row',
      fields: [
        { name: 'name', label: 'Church name', type: 'text', admin: { width: '50%', placeholder: 'Grace Community Church' } },
        { name: 'short', label: 'Short name', type: 'text', admin: { width: '25%', placeholder: 'Grace Community', description: 'How people say it.' } },
        { name: 'town', label: 'Town or city', type: 'text', admin: { width: '25%', placeholder: 'Annapolis' } },
      ],
    },
    {
      type: 'collapsible',
      label: 'Logo',
      fields: [
        { name: 'logo', label: 'Logo for light backgrounds', type: 'upload', relationTo: 'media', admin: { description: 'A PNG with a clear (transparent) background works best. Wide or stacked logos both fit.' } },
        { name: 'logoDark', label: 'Logo for dark backgrounds (optional)', type: 'upload', relationTo: 'media', admin: { description: 'A white or light version. Without it, dark areas show your small icon and name in text.' } },
        { name: 'mark', label: 'Small square icon (optional)', type: 'upload', relationTo: 'media', admin: { description: 'Used in tight spots, like the corner of this dashboard. Without it, your main logo is used.' } },
      ],
    },
    {
      type: 'collapsible',
      label: 'Colors and fonts',
      admin: { description: 'Leave both empty to keep the colors that come with your design. Colors that would be hard to read are adjusted automatically so text stays legible.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'main', label: 'Main color', type: 'text', validate: hex, admin: { width: '50%', placeholder: '#5B3FD9', description: 'Buttons and links.' } },
            { name: 'accent', label: 'Accent color', type: 'text', validate: hex, admin: { width: '50%', placeholder: '#FFB347', description: 'Highlights and small labels.' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'fontHead', label: 'Heading font', type: 'select', options: fontOptions(HEADING_FONTS), admin: { width: '50%', description: 'Leave empty to keep the font your design came with.' } },
            { name: 'fontBody', label: 'Text font', type: 'select', options: fontOptions(BODY_FONTS), admin: { width: '50%', description: 'Paragraphs, menus and buttons.' } },
          ],
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Homepage headline and About',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'headline1', label: 'Headline, first line', type: 'text', admin: { width: '50%', placeholder: 'Deep roots.' } },
            { name: 'headline2', label: 'Headline, second line', type: 'text', admin: { width: '50%', placeholder: 'Open doors.' } },
          ],
        },
        { name: 'lede', label: 'One or two sentences under the headline', type: 'textarea' },
        { name: 'aboutTitle', label: 'About section title', type: 'text', admin: { placeholder: 'A church you can grow up in.' } },
        { name: 'about', label: 'About your church', type: 'textarea', admin: { description: 'One or two short paragraphs. Leave a blank line between them.', rows: 6 } },
      ],
    },
    { name: 'handle', label: 'Social handle (optional)', type: 'text', admin: { placeholder: '@gracecommunity' } },
    {
      name: 'notifyEmail',
      label: 'Where website messages go',
      type: 'email',
      admin: {
        placeholder: 'office@yourchurch.org',
        description: 'Every new visit card, prayer request and sign-up is also emailed here. They are always kept in the Inbox, with or without this.',
      },
    },
  ],
}
