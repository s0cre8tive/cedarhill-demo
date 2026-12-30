import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import React from 'react'
import { CHURCHES } from '../../churches/churches'
import { LOOK_CSS } from '../../looks/css'
import { LOOKS } from '../../looks/looks'
import { has, pinnedPackage } from '../../lib/packageView'
import { viewPackage } from '../../lib/viewPackage'
import { aiWriterReady } from '../../lib/aiWriter'
import { VIDEO_LOOKS } from '../../looks/videoLooks'
import { canInviteStaff } from '../../lib/setupEndpoints'
import { SAMPLE, STARTER_INFO } from '../../lib/starter'
import { SetupClient, type SetupStart } from './SetupClient'
import { BODY_FONTS, FONTS, HEADING_FONTS } from '../../churches/fonts'
import { designBackground } from '../../churches/color-css'

/** Designs with a screenshot in public/looks. Retake one after its layout changes (see claude/SETUP-RULES-DEC-25.md). */
const SHOTS = ['cedar', 'lantern', 'meadow', 'hearth', 'summit', 'riverbend', 'daybreak', 'renew', 'overflow', 'bloom', 'anthem', 'mosaic']

/**
 * /admin/setup: the questionnaire a church answers at first sign-in. Ten short screens: church name,
 * design, logo, colors, where and when, homepage words, pastors, ministries, photos, and links
 * (an eleventh, inviting staff, shows for the Pastor / Admin on a church's own site). The answers are
 * saved to the same places staff edit later: Brand & Church Details, Service Times & Contact, Leaders,
 * Ministries, Photos, and Social. It ends on a checklist of what is theirs and what is still a sample.
 */
export async function Setup({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user } = req
  const admin = payload.config.routes.admin
  if (!user) redirect(`${admin}/login?redirect=${encodeURIComponent(`${admin}/setup`)}`)
  const role = (user as unknown as { role?: string }).role
  if (role !== 'admin' && role !== 'editor') redirect(admin)

  const [brand, info, extras, leaders, ministries, photos] = await Promise.all([
    payload.findGlobal({ slug: 'brand', depth: 1 }),
    payload.findGlobal({ slug: 'church-info', depth: 0 }),
    payload.findGlobal({ slug: 'site-extras', depth: 0 }),
    payload.find({ collection: 'leaders', sort: 'order', limit: 20, depth: 1, pagination: false }),
    payload.find({ collection: 'ministries', sort: 'order', limit: 40, depth: 0, pagination: false }),
    payload.find({ collection: 'media', limit: 300, depth: 0, pagination: false }),
  ])
  // Sample pastors and ministries are not offered back as the church's own: those screens start empty,
  // and the samples are replaced when the church adds its first.
  const sampleLeaders = leaders.docs.every((l) => SAMPLE.leaders.includes(l.name))
  const sampleMinistries = ministries.docs.every((m) => SAMPLE.ministries.includes(m.name))
  const ownPhotos = photos.docs.filter((p) => !String(p.filename ?? '').startsWith(SAMPLE.photoPrefix))
  const count = (spot: string) => ownPhotos.filter((p) => p.spot === spot).length
  const sp = (await searchParams) as Record<string, string | string[] | undefined> | undefined
  const openAt = typeof sp?.step === 'string' ? sp.step : ''
  const demo = !pinnedPackage()
  // Until the setup has been finished once, the form starts empty: on the demo so a visitor sees their own
  // answers take over a sample site, and on a new church's site so it never opens pre-filled with the sample
  // church's address. (A site whose details were already typed into Service Times & Contact keeps them.)
  const fresh = !brand.setupDone && (demo || !info.street || info.street === STARTER_INFO.street)
  const url = (v: unknown) => (v && typeof v === 'object' ? ((v as { url?: string | null }).url ?? '') : '')
  const token = (slug: string, name: string) => LOOK_CSS[slug]?.match(new RegExp(`--${name}:(#[0-9A-Fa-f]{6})`))?.[1]

  const start: SetupStart = {
    demo,
    done: Boolean(brand.setupDone),
    name: brand.name || '',
    short: brand.short || '',
    town: brand.town || '',
    look: String(info.look || 'cedar'),
    logo: url(brand.logo),
    logoDark: url(brand.logoDark),
    mark: url(brand.mark),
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
    liveLink: fresh ? '' : info.liveLink || '',
    fontHead: brand.fontHead || '',
    bg: brand.bg || '',
    ink: brand.ink || '',
    dark: brand.dark || '',
    dashName: brand.dashName || '',
    dashMain: brand.dashMain || '',
    dashAccent: brand.dashAccent || '',
    dashFontHead: brand.dashFontHead || '',
    dashFontBody: brand.dashFontBody || '',
    onlineOnly: Boolean(brand.onlineOnly),
    // Until the setup has been finished, no tradition is chosen yet: the church picks on the first screen.
    tradition: brand.setupDone || (brand.tradition && brand.tradition !== 'nondenom') ? String(brand.tradition || 'nondenom') : '',
    fontBody: brand.fontBody || '',
    fonts: { head: HEADING_FONTS.map((k) => ({ key: k, label: FONTS[k].label, css: FONTS[k].css, google: FONTS[k].google })), body: BODY_FONTS.map((k) => ({ key: k, label: FONTS[k].label, css: FONTS[k].css, google: FONTS[k].google })) },
    handle: fresh ? '' : extras.handle || brand.handle || '',
    instagram: fresh ? '' : extras.instagram || '',
    facebook: fresh ? '' : extras.facebook || '',
    youtube: fresh ? '' : extras.youtube || '',
    tiktok: fresh ? '' : extras.tiktok || '',
    notifyEmail: fresh ? '' : brand.notifyEmail || '',
    analyticsId: fresh ? '' : brand.analyticsId || '',
    leaders: sampleLeaders ? [] : leaders.docs.map((l) => ({ id: l.id, name: l.name, title: l.title || '', bio: l.bio || '', story: l.story || '', photo: url(l.photo) })),
    beliefsIntro: brand.beliefsIntro || '',
    beliefs: (brand.beliefs ?? []).map((b) => ({ title: b.title || '', text: b.text || '', refs: b.refs || '' })),
    replaceLeaders: sampleLeaders ? leaders.docs.map((l) => l.id) : [],
    ministries: sampleMinistries ? [] : ministries.docs.map((m) => ({ id: m.id, name: m.name, meets: m.meets || '', leaderName: m.leaderName || '', tagline: m.tagline || '' })),
    replaceMinistries: sampleMinistries ? ministries.docs.map((m) => m.id) : [],
    photoCounts: { hero: count('hero'), gallery: count('gallery'), visit: count('visit') },
    canInvite: role === 'admin' && canInviteStaff(),
    canAI: has(await viewPackage(), 'aiWriter') && aiWriterReady(),
    // Growth and Embark: a short video behind the homepage header, on the designs it suits.
    canVideo: has(await viewPackage(), 'headerVideo'),
    videoLooks: VIDEO_LOOKS,
    video: ((v) => (v ? { id: v.id, url: v.url ?? '' } : null))(photos.docs.find((p) => p.spot === 'heroVideo')),
    openAt,
    looks: LOOKS.map((l) => ({
      slug: l.slug,
      name: l.name,
      tier: l.tier,
      blurb: l.blurb,
      // The page background the design is drawn on (Cedar, Lantern and the newer layouts keep theirs in their own stylesheets).
      bg: designBackground(l.slug),
      main: token(l.slug, 'acc') ?? CHURCHES[l.slug].colors.main,
      accent: token(l.slug, 'hi') ?? CHURCHES[l.slug].colors.accent,
      sample: CHURCHES[l.slug].name,
      // A screenshot of the design's sample site (public/looks/<slug>.jpg). Designs without one yet show their colors.
      shot: SHOTS.includes(l.slug) ? `/looks/${l.slug}.jpg` : '',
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
