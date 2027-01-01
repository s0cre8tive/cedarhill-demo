import type { GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { DEFAULT_TRADITION, TRADITIONS } from '../churches/traditions'
import { aiHelp } from '../collections/aiHelp'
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
      name: 'published',
      label: 'Website is published',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Off: your site is a private draft that only signed-in staff can see; visitors get a short “coming soon” page. On: everyone can see it. The dashboard home page has a Publish button with a checklist.' },
    },
    // The church's own website address and whether it is live. Filled in by the "Your website address" screen.
    { name: 'siteDomain', type: 'text', admin: { hidden: true } },
    { name: 'siteDomainLive', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
    { name: 'oldSite', label: 'Website before Kingdom Kit', type: 'text', admin: { position: 'sidebar', readOnly: true, description: 'The address given at setup for the head start.' } },
    // The free website check's result for the old site, and for this one once it is live. Filled in by the setup and the dashboard.
    { name: 'checkBefore', type: 'json', admin: { hidden: true } },
    { name: 'checkAfter', type: 'json', admin: { hidden: true } },
    { name: 'publishedAt', label: 'First published', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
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
        { name: 'mark', label: 'Browser tab icon (optional)', type: 'upload', relationTo: 'media', admin: { description: 'A small square version of your logo. It shows in the browser tab and in the corner of this dashboard. Until you add one, the tab shows Kingdom Kit’s icon.' } },
      ],
    },
    {
      type: 'collapsible',
      label: 'Colors and fonts',
      admin: { description: 'Leave any of these empty to keep what comes with your design. Colors that would be hard to read are adjusted automatically so text stays legible.' },
      fields: [
        // The palette and fonts the website is using right now, shown as swatches and type samples. It follows the
        // boxes below as they are typed in, and a swatch can be clicked to pick a color.
        { name: 'palette', type: 'ui', admin: { components: { Field: '@/components/admin/BrandPalette#BrandPalette' } } },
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
            { name: 'bg', label: 'Background color', type: 'text', validate: hex, admin: { width: '33%', placeholder: '#FFFFFF', description: 'The page behind everything. Keep it on the same side as your design: light for a light design, dark for a dark one.' } },
            { name: 'ink', label: 'Text color', type: 'text', validate: hex, admin: { width: '33%', placeholder: '#1C1633', description: 'Headings and paragraphs. Deepened automatically if it would be hard to read.' } },
            { name: 'dark', label: 'Dark sections color', type: 'text', validate: hex, admin: { width: '33%', placeholder: '#14213D', description: 'The deep panels and the footer. Kept dark enough for white text.' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'fontHead', label: 'Heading font', type: 'select', options: fontOptions(HEADING_FONTS), admin: { width: '50%', description: 'Leave empty to keep the font your design came with. A font your design does not offer is set aside; the setup shows the list for your design.' } },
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
        { name: 'lede', label: 'One or two sentences under the headline', type: 'textarea', admin: { components: aiHelp('lede', 'lede') } },
        { name: 'aboutTitle', label: 'About section title', type: 'text', admin: { placeholder: 'A church you can grow up in.' } },
        { name: 'about', label: 'About your church', type: 'textarea', admin: { components: aiHelp('about', 'about'), description: 'One or two short paragraphs. Leave a blank line between them.', rows: 6 } },
      ],
    },
    {
      type: 'collapsible',
      label: 'What we believe',
      admin: { description: 'Your statement of beliefs. It shows on the “Our pastors and what we believe” page, which visitors reach from the button under your pastors. Leave it empty and the page shows your pastors only.' },
      fields: [
        { name: 'beliefsIntro', label: 'A sentence or two before the list (optional)', type: 'textarea', admin: { rows: 3, placeholder: 'These are the beliefs at the center of our church.' } },
        {
          name: 'beliefs',
          label: 'Beliefs',
          labels: { singular: 'Belief', plural: 'Beliefs' },
          type: 'array',
          maxRows: 24,
          admin: { initCollapsed: true, components: { RowLabel: '@/components/admin/BeliefRowLabel#BeliefRowLabel' } },
          fields: [
            { name: 'title', label: 'Heading', type: 'text', maxLength: 80, admin: { placeholder: 'The Bible' } },
            { name: 'text', label: 'What you believe about it', type: 'textarea', required: true, maxLength: 1600, admin: { rows: 4 } },
            { name: 'refs', label: 'Scripture references (optional)', type: 'text', maxLength: 200, admin: { placeholder: '2 Timothy 3:16–17; Psalm 119:105', description: 'Separate them with a semicolon.' } },
          ],
        },
      ],
    },
    { name: 'handle', label: 'Social handle (optional)', type: 'text', admin: { placeholder: '@gracecommunity' } },
    {
      type: 'collapsible',
      label: 'Your dashboard',
      admin: { description: 'This dashboard follows your website’s colors and fonts. Give it a name of its own, or different colors and fonts, here.' },
      fields: [
        { name: 'dashName', label: 'Dashboard name', type: 'text', maxLength: 40, admin: { placeholder: 'Grace HQ', description: 'Shown on the sign-in screen and at the top of the home page. Empty = “Website Dashboard”.' } },
        {
          type: 'row',
          fields: [
            { name: 'dashMain', label: 'Dashboard main color', type: 'text', validate: hex, admin: { width: '50%', description: 'Buttons, links and headings in the dashboard.' } },
            { name: 'dashAccent', label: 'Dashboard accent color', type: 'text', validate: hex, admin: { width: '50%' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'dashFontHead', label: 'Dashboard heading font', type: 'select', options: fontOptions(HEADING_FONTS), admin: { width: '50%' } },
            { name: 'dashFontBody', label: 'Dashboard text font', type: 'select', options: fontOptions(BODY_FONTS), admin: { width: '50%' } },
          ],
        },
      ],
    },
    {
      name: 'movingBand',
      label: 'Show the scrolling band',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'Some designs (Lantern, Summit, Riverbend and Anthem) have a band of words that scrolls across the page. Turn this off for a still page; the design closes the gap on its own. It can also be switched from “Edit this page”.' },
    },
    {
      name: 'tradition',
      label: 'Your church’s denomination',
      type: 'select',
      defaultValue: DEFAULT_TRADITION,
      options: TRADITIONS.map((t) => ({ label: t.includes && t.key !== 'other' ? `${t.label} · ${t.includes}` : t.label, value: t.key })),
      admin: {
        isClearable: false,
        description: 'Sets the words your website and this dashboard start with: your worship day (Sunday, Sabbath), what the service and your leaders are called, and which church-year dates the calendar marks. Anything you have reworded yourself stays as you wrote it.',
      },
    },
    {
      name: 'onlineOnly',
      label: 'We are an online-only church',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'No street address is shown or asked for. Instead, add the web address where you meet under Service Times & Contact (Livestream link); “Get directions” becomes “Join us online”.' },
    },
    {
      name: 'analyticsId',
      label: 'Google Analytics ID (optional)',
      type: 'text',
      validate: (v: unknown) => !v || /^G-[A-Z0-9]{6,14}$/.test(String(v).trim()) || 'It starts with G- and is in your Google Analytics account under Admin, Data streams.',
      admin: { placeholder: 'G-XXXXXXXXXX', description: 'Paste your Measurement ID to see how many people visit and which pages they read. Free from Google. Leave empty to skip it.' },
    },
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
