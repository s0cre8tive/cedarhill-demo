import type { AdminViewServerProps } from 'payload'
import { traditionWording } from '../../lib/wordingServer'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import React from 'react'
import { namesOf } from '../../churches/churches'
import { currentChurch } from '../../churches/current'
import { LOOKS } from '../../looks/looks'
import manifest from '../../wording/manifest.json'
import { WordingClient, type WordingSection } from './WordingClient'

type Group = Array<{ label: string; items: Array<{ text: string; quiet?: boolean }> }>
const M = manifest as Record<string, Group>
/** Designs with their own layout have their own list; the rest still share one. Pop-up forms come with the newer layouts. */
const OWN = ['cedar', 'lantern', 'meadow', 'summit', 'riverbend']
const POPUPS = ['lantern', 'meadow', 'summit', 'riverbend']

/** Where the things inside a section are edited: the wording page covers the built-in lines, these cover the content. */
const CONTENT: Record<string, Array<[string, string]>> = {
  Header: [['Headline and logo', '/globals/brand'], ['Header photos', '/collections/media']],
  About: [['About text', '/globals/brand'], ['Photos', '/collections/media']],
  Ministries: [['Ministries', '/collections/ministries']],
  'Calendar and events': [['Events', '/collections/events']],
  'Calendar and events page': [['Events', '/collections/events']],
  Sermons: [['Sermons', '/collections/sermons']],
  'Sermons page': [['Sermons', '/collections/sermons']],
  'This week’s message': [['Sermons', '/collections/sermons']],
  Pastors: [['Pastors and staff', '/collections/leaders']],
  'Plan your visit': [['Address and service times', '/globals/church-info']],
  'Plan your visit page': [['Address and service times', '/globals/church-info']],
  'Service times': [['Service times', '/globals/church-info']],
  Questions: [['Questions and answers', '/collections/faqs']],
  Stories: [['Stories', '/collections/stories']],
  Journal: [['Articles', '/collections/articles']],
  'Social and extras': [['Social, verse and neighborhoods', '/globals/site-extras'], ['Sermon clips', '/collections/clips']],
  Giving: [['Giving link', '/globals/church-info']],
  Footer: [['Address and contact', '/globals/church-info'], ['Social links', '/globals/site-extras']],
  Banner: [['Announcement banner', '/globals/announcement']],
}

/**
 * /admin/wording: every line of wording that comes with the church's design, in the order it appears on the
 * site, grouped by section. Staff rewrite any line, put any line back, and restore an earlier save.
 */
export async function WordingView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user } = req
  const admin = payload.config.routes.admin
  if (!user) redirect(`${admin}/login?redirect=${encodeURIComponent(`${admin}/wording`)}`)
  const role = (user as unknown as { role?: string }).role
  if (role !== 'admin' && role !== 'editor') redirect(admin)

  const [info, doc, church] = await Promise.all([payload.findGlobal({ slug: 'church-info', depth: 0 }), payload.findGlobal({ slug: 'wording', depth: 0 }), currentChurch()])
  const slug = String(info.look || 'cedar')
  const look = LOOKS.find((l) => l.slug === slug) ?? LOOKS[0]
  const part = (id: string, group: Group, area: string): WordingSection[] =>
    group.map((s) => ({
      id: `${id}:${s.label}`,
      area,
      label: s.label,
      items: s.items,
      links: (CONTENT[s.label] ?? []).map(([label, href]) => ({ label, href: `${admin}${href}` })),
    }))
  const sections = [
    ...part('site', M[OWN.includes(slug) ? slug : 'shared'] ?? [], 'Your website'),
    ...(POPUPS.includes(slug) ? part('popups', M.popups ?? [], 'Forms') : []),
    ...part('forms', M.forms ?? [], 'Forms'),
  ]
  const saved = doc.overrides && typeof doc.overrides === 'object' && !Array.isArray(doc.overrides) ? (doc.overrides as Record<string, string>) : {}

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
      <div className="ch-setup ch-words">
        <WordingClient sections={sections} saved={saved} base={traditionWording(church.tradition)} names={namesOf(church)} design={look.name} admin={admin} />
      </div>
    </DefaultTemplate>
  )
}
