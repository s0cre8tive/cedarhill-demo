import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import React from 'react'
import { currentChurch } from '../../churches/current'
import { CHURCHES } from '../../churches/churches'
import { LOOK_CSS } from '../../looks/css'
import { LOOKS } from '../../looks/looks'
import { pinnedPackage } from '../../lib/packageView'
import { SetupClient, type SetupStart } from './SetupClient'

/**
 * /admin/setup: the questionnaire a church answers at first sign-in. Six short screens: church name,
 * design, logo, colors, where and when, and the homepage headline. The answers are saved to
 * Brand & Church Details and Service Times & Contact, where staff can change them later.
 */
export async function Setup({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user } = req
  const admin = payload.config.routes.admin
  if (!user) redirect(`${admin}/login?redirect=${encodeURIComponent(`${admin}/setup`)}`)
  const role = (user as unknown as { role?: string }).role
  if (role !== 'admin' && role !== 'editor') redirect(admin)

  const [brand, info, church] = await Promise.all([
    payload.findGlobal({ slug: 'brand', depth: 1 }),
    payload.findGlobal({ slug: 'church-info', depth: 0 }),
    currentChurch(),
  ])
  const demo = !pinnedPackage()
  // On the demo the form starts empty, so a visitor sees their own answers take over a sample site.
  const fresh = demo && !brand.setupDone
  const url = (v: unknown) => (v && typeof v === 'object' ? ((v as { url?: string | null }).url ?? '') : '')
  const token = (slug: string, name: string) => LOOK_CSS[slug]?.match(new RegExp(`--${name}:(#[0-9A-Fa-f]{6})`))?.[1]

  const start: SetupStart = {
    demo,
    done: Boolean(brand.setupDone),
    name: fresh ? '' : brand.name || church.name,
    short: fresh ? '' : brand.short || church.short,
    town: fresh ? '' : brand.town || church.town,
    look: String(info.look || 'cedar'),
    logo: url(brand.logo),
    logoDark: url(brand.logoDark),
    main: brand.main || '',
    accent: brand.accent || '',
    street: fresh ? '' : info.street || '',
    cityLine: fresh ? '' : info.cityLine || '',
    phone: fresh ? '' : info.phone || '',
    email: fresh ? '' : info.email || '',
    givingLink: fresh ? '' : info.givingLink || '',
    services: fresh || !info.services?.length ? [{ name: 'Sunday Worship', day: 'Sunday', time: '' }] : info.services.map((s) => ({ name: s.name, day: s.day || '', time: s.time })),
    headline1: fresh ? '' : brand.headline1 || '',
    headline2: fresh ? '' : brand.headline2 || '',
    lede: fresh ? '' : brand.lede || '',
    about: fresh ? '' : brand.about || '',
    looks: LOOKS.map((l) => ({
      slug: l.slug,
      name: l.name,
      tier: l.tier,
      blurb: l.blurb,
      bg: token(l.slug, 'bg') ?? '#1C1633',
      main: token(l.slug, 'acc') ?? CHURCHES[l.slug].colors.main,
      accent: token(l.slug, 'hi') ?? CHURCHES[l.slug].colors.accent,
      sample: CHURCHES[l.slug].name,
    })),
  }

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={payload}
      permissions={permissions}
      searchParams={searchParams}
      user={user ?? undefined}
      visibleEntities={visibleEntities}
      viewActions={payload.config.admin?.components?.actions}
    >
      <div className="ch-setup">
        <SetupClient start={start} admin={admin} />
      </div>
    </DefaultTemplate>
  )
}
