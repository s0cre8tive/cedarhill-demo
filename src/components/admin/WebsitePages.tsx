import type { AdminViewServerProps } from 'payload'
import { officeWords } from '../../lib/traditionServer'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import React from 'react'
import { currentChurch } from '../../churches/current'
import { sitePages } from '../../lib/wordingServer'
import { viewHas } from '../../lib/viewPackage'

/**
 * /admin/website: the website, page by page.
 *
 * A first-time tester (Dec 30, 2026) asked for the editing screen to be broken down by the pages on the site:
 * "a column that says Home, and under that everything on the home page you can edit, then About, and so on",
 * so someone who has never seen the back office can point and click. Nothing is edited here: each line opens
 * the one place that thing is changed, and each page has a button to open it and edit on the page itself.
 */
type Row = { what: string; note?: string; href: string; out?: boolean }
type Card = { id: string; title: string; about: string; open?: string; rows: Row[] }

export async function WebsitePages(props: AdminViewServerProps) {
  const { say } = await officeWords()
  const { initPageResult, params, searchParams } = props
  const { req, permissions, visibleEntities, locale } = initPageResult
  const { payload, user } = req
  const admin = payload.config.routes.admin
  if (!user) redirect(`${admin}/login?redirect=${encodeURIComponent(`${admin}/website`)}`)
  const role = (user as unknown as { role?: string }).role
  if (role !== 'admin' && role !== 'editor') redirect(admin)

  const church = await currentChurch()
  const [added, library, guestCare, sundays, canPages] = await Promise.all([
    sitePages(church).catch(() => []),
    viewHas('library'),
    viewHas('guestCare'),
    viewHas('sundays'),
    viewHas('pages'),
  ])
  const a = (path: string) => `${admin}${path}`

  const cards: Card[] = [
    {
      id: 'home',
      title: 'Home page',
      about: 'The first page a visitor lands on.',
      open: '/?edit=1',
      rows: [
        { what: 'Top banner', note: 'The strip above the menu', href: a('/globals/announcement') },
        { what: 'Headline and welcome line', note: 'The big words over the header', href: a('/globals/brand') },
        { what: 'Header photos or video', href: a('/photos') },
        { what: 'Service times', href: a('/globals/church-info') },
        { what: 'Coming up', note: 'Your next events', href: a('/collections/events') },
        { what: 'This week’s message', note: 'Your latest sermon', href: a('/collections/sermons') },
        { what: 'Ministries', href: a('/collections/ministries') },
        { what: 'Pastors', href: a('/collections/leaders') },
        { what: 'Stories', href: a('/collections/stories') },
      ],
    },
    {
      id: 'about',
      title: 'About and what we believe',
      about: 'Who you are, who leads, and what you believe.',
      open: '/beliefs',
      rows: [
        { what: 'About your church', href: a('/globals/brand') },
        { what: 'Pastors and their stories', href: a('/collections/leaders') },
        { what: 'Statement of beliefs', href: a('/globals/brand') },
      ],
    },
    {
      id: 'visit',
      title: 'Plan a visit',
      about: 'What a first-time guest needs before Sunday.',
      open: '/visit',
      rows: [
        { what: 'Address, phone and email', href: a('/globals/church-info') },
        { what: 'Service times', href: a('/globals/church-info') },
        { what: 'Visit photo', href: a('/photos') },
        { what: 'Questions and answers', href: a('/collections/faqs') },
      ],
    },
    {
      id: 'events',
      title: 'Events',
      about: 'The calendar on your home page and each event’s sign-up page.',
      rows: [
        { what: 'Add or change an event', href: a('/collections/events') },
        ...(sundays ? [{ what: 'Who signed up', href: a('/collections/signups') }] : []),
      ],
    },
    {
      id: 'sermons',
      title: 'Sermons',
      about: library ? 'This week’s message and the sermon library.' : 'This week’s message.',
      open: library ? '/watch' : undefined,
      rows: [
        { what: 'Post or change a sermon', href: a('/collections/sermons') },
        { what: 'Short clips', href: a('/collections/clips') },
        { what: 'Sermon artwork', href: a('/photos') },
      ],
    },
    {
      id: 'give',
      title: 'Give',
      about: 'Where the Give button sends people.',
      open: '/give',
      rows: [{ what: 'Giving link', href: a('/globals/church-info') }],
    },
    {
      id: 'forms',
      title: 'Forms people fill in',
      about: 'Plan a visit, prayer, connect and the rest. Every answer lands in your Inbox.',
      rows: [
        { what: 'Read what came in', note: 'Inbox', href: a('/collections/inbox') },
        ...(guestCare ? [{ what: 'See who is following up', note: 'Follow-up board', href: a('/pipeline') }] : []),
        { what: 'Change the words on a form', href: a('/wording') },
      ],
    },
    {
      id: 'every',
      title: 'On every page',
      about: 'The parts that follow a visitor around the site.',
      rows: [
        { what: 'Logo, colors and fonts', href: a('/globals/brand') },
        { what: 'Menu, headings and button words', href: a('/wording') },
        { what: 'Footer: address and contact', href: a('/globals/church-info') },
        { what: 'Footer: social links', href: a('/globals/site-extras') },
      ],
    },
  ]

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
      <div className="ch-pipe ch-easy ch-pages">
        <div className="ch-pipe__head">
          <div>
            <p className="ch-kicker">Website</p>
            <h1>Edit your website</h1>
            <p className="ch-pages__lede">Your site, one page at a time. Pick the page, then pick what you want to change.</p>
          </div>
          <a className="ch-pages__live" href="/?edit=1" target="_blank" rel="noopener">
            Edit on the page itself ↗
          </a>
        </div>

        <div className="ch-pages__grid">
          {cards.map((c) => (
            <section key={c.id} className="ch-pagecard" aria-labelledby={`pg-${c.id}`}>
              <header>
                <div>
                  <h2 id={`pg-${c.id}`}>{say(c.title)}</h2>
                  <p>{say(c.about)}</p>
                </div>
                {c.open && (
                  <a className="ch-pagecard__open" href={c.open} target="_blank" rel="noopener" aria-label={`Open ${c.title} on your site`}>
                    Open ↗
                  </a>
                )}
              </header>
              <ul>
                {c.rows.map((r) => (
                  <li key={r.what}>
                    <a href={r.href}>
                      <span>
                        <b>{say(r.what)}</b>
                        {r.note && <small>{say(r.note)}</small>}
                      </span>
                      <i aria-hidden="true">Change →</i>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <section className="ch-pagecard ch-pagecard--added" aria-labelledby="pg-added">
            <header>
              <div>
                <h2 id="pg-added">Pages you added</h2>
                <p>{canPages ? 'Extra pages you built yourself, like Missions or Staff.' : 'Your plan is one page. Growth and Embark can add more.'}</p>
              </div>
            </header>
            <ul>
              {added.map((p) => (
                <li key={p.slug}>
                  <a href={`/${p.slug}?edit=1`} target="_blank" rel="noopener">
                    <span>
                      <b>{p.title || p.slug}</b>
                      <small>/{p.slug}</small>
                    </span>
                    <i aria-hidden="true">Edit ↗</i>
                  </a>
                </li>
              ))}
              {canPages && (
                <li>
                  <a href="/?edit=1" target="_blank" rel="noopener">
                    <span>
                      <b>Add a page</b>
                      <small>Opens your site with the editor on. Choose Pages.</small>
                    </span>
                    <i aria-hidden="true">Start ↗</i>
                  </a>
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </DefaultTemplate>
  )
}
