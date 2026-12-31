import { kitPackage } from '../lib/package'
import type { GlobalAfterChangeHook, GlobalConfig } from 'payload'
import { LOOKS } from '../looks/looks'
import { anyone, isStaff, hiddenForLeaders } from '../access'
import { logGlobal } from '../lib/changeLog'
import { pinnedPackage } from '../lib/packageView'
import { LOOK_COOKIE } from '../looks/looks'

/**
 * Demo only. Each visitor's design (and so their sample church) is remembered in a cookie, which wins over
 * the design saved here. When someone saves a different design in the dashboard, their own cookie follows it,
 * so "View the website" and the dashboard itself switch to the church they just picked.
 */
const followDesign: GlobalAfterChangeHook = async ({ doc, previousDoc }) => {
  if (pinnedPackage() || !doc?.look || doc.look === previousDoc?.look) return doc
  try {
    const { cookies } = await import('next/headers')
    ;(await cookies()).set(LOOK_COOKIE, String(doc.look), { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' })
  } catch {
    // Saved outside a browser request (seeding, the nightly reset): there is no visitor to follow.
  }
  return doc
}

export const ChurchInfo: GlobalConfig = {
  slug: 'church-info',
  // Every save is kept, so staff can compare with an earlier one and bring it back (the Versions tab).
  versions: { max: 30 },
  label: 'Service Times & Contact',
  admin: {
    hideAPIURL: true,
    group: 'Website',
    hidden: hiddenForLeaders,
    description: 'Service times show in the scrolling banner, the Visit section and on every form.',
  },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: [...logGlobal('Service times & contact', 'church-info'), followDesign] },
  fields: [
    {
      name: 'look',
      label: 'Website design',
      type: 'select',
      defaultValue: 'cedar',
      options: LOOKS.map((l) => ({ label: `${l.name} · ${l.blurb}`, value: l.slug })),
      admin: {
        isClearable: false,
        description: pinnedPackage()
          ? 'Pick any of the designs. Your words, photos, events and sermons stay the same. Press Save to switch.'
          : 'Pick any of the designs and press Save. On this demo each design is its own sample church, so the name, logo and colors change with it.',
      },
    },
    {
      name: 'services',
      label: 'Service times',
      type: 'array',
      labels: { singular: 'Service', plural: 'Services' },
      admin: { initCollapsed: false, components: { RowLabel: '@/components/admin/ServiceRowLabel#ServiceRowLabel' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'name', label: 'Service name', type: 'text', required: true, admin: { width: '40%', placeholder: 'Sunday Worship' } },
            { name: 'day', label: 'Day', type: 'text', admin: { width: '25%', placeholder: 'Sunday' } },
            { name: 'time', label: 'Time', type: 'text', required: true, admin: { width: '35%', placeholder: '10:00 AM' } },
          ],
        },
        { name: 'note', label: 'Short note (optional)', type: 'text', admin: { placeholder: 'Kids check-in opens 10:10' } },
      ],
    },
    {
      type: 'collapsible',
      label: 'Address, phone & links',
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'street', label: 'Street', type: 'text', admin: { width: '50%' } },
            { name: 'cityLine', label: 'City, State ZIP', type: 'text', admin: { width: '50%' } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'phone', label: 'Phone', type: 'text', admin: { width: '50%' } },
            { name: 'email', label: 'Office email', type: 'text', admin: { width: '50%' } },
          ],
        },
        { name: 'givingLink', label: 'Online giving link', type: 'text' },
        {
          name: 'givingOnSite',
          label: 'Keep giving on our website',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            // An Embark and Cathedral feature.
            condition: () => kitPackage() === 'cathedral',
            description: 'On: your Give buttons open a Give page on your own site. With Tithe.ly or Planning Center Giving, the giving form opens over that page and people never leave your site. With Pushpay, Givelify or any other provider, the page has one button that opens it. Off: Give buttons go straight to your giving provider.',
          },
        },
        { name: 'liveLink', label: 'Watch live link (optional)', type: 'text', admin: { description: 'Adds a "Watch Live" button to the top of the homepage.' } },
      ],
    },
  ],
}
