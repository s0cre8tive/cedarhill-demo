import React from 'react'
import { blockKey, isEmptyBlock, labelOf, safeLink, videoEmbed, type Block } from '../lib/blocks'

/** An added section with its photos looked up. */
export type ShownBlock = Block & {
  shot: { url: string; alt: string } | null
  shots: Array<{ url: string; alt: string }>
  /** People, with each photo looked up. */
  faces?: Array<{ name: string; role: string; shot: { url: string; alt: string } | null }>
}

/** Typed text becomes paragraphs: a blank line starts a new one, a single line break stays a line break. Never HTML. */
const Paragraphs = ({ text }: { text?: string }) => (
  <>
    {(text ?? '')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p, i) => (
        <p key={i}>
          {p.split('\n').map((line, j) => (
            <React.Fragment key={j}>
              {j > 0 && <br />}
              {line}
            </React.Fragment>
          ))}
        </p>
      ))}
  </>
)

const Button = ({ b }: { b: Block }) => {
  const href = safeLink(b.link)
  if (!b.label || !href) return null
  const away = /^https?:/i.test(href)
  return (
    <a className="kkx-btn" href={href} {...(away ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {b.label}
    </a>
  )
}

/**
 * One section a church added to its page. The markup is the same in every design; `added.css` draws it with
 * the design's own fonts, colors, corners and buttons, so it looks like it came with the design.
 */
export function Added({ block: b, ...rest }: { block: ShownBlock } & Record<string, unknown>) {
  const embed = b.type === 'video' ? videoEmbed(b.url) : ''
  // Only staff are ever handed an empty section (see shownBlocks): a note so they can find it and fill it in.
  if (isEmptyBlock(b) || (b.type === 'gallery' && !b.shots.length))
    return (
      <section {...rest} className="kkx kkx--empty" data-kk-added={blockKey(b.id)}>
        <div className="kkx-in">
          <p>
            <b>{labelOf(b.type)}{b.heading ? `: ${b.heading}` : ''}.</b> Nothing in this section yet, so visitors do not see it. Open “Edit this page” and press Edit on it to {b.type === 'gallery' || b.type === 'people' ? 'add photos' : 'fill it in'}.
          </p>
        </div>
      </section>
    )
  const initials = (n: string) => n.replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return (
    <section {...rest} className={`kkx kkx--${b.type} kkx--${b.tone ?? 'plain'}`} data-kk-added={blockKey(b.id)}>
      <div className="kkx-in">
        {b.type === 'text' && (
          <div className="kkx-text">
            {b.heading && <h2>{b.heading}</h2>}
            <Paragraphs text={b.body} />
          </div>
        )}
        {b.type === 'photoText' && (
          <div className={`kkx-split${b.side === 'right' ? ' kkx-split--right' : ''}${b.shot ? '' : ' kkx-split--solo'}`}>
            {b.shot && (
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.shot.url} alt={b.shot.alt} loading="lazy" />
              </figure>
            )}
            <div className="kkx-text">
              {b.heading && <h2>{b.heading}</h2>}
              <Paragraphs text={b.body} />
              <Button b={b} />
            </div>
          </div>
        )}
        {b.type === 'gallery' && (
          <>
            {b.heading && <h2>{b.heading}</h2>}
            <div className={`kkx-grid kkx-grid--${Math.min(b.shots.length, 6)}`}>
              {b.shots.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={p.url} alt={p.alt} loading="lazy" />
              ))}
            </div>
          </>
        )}
        {b.type === 'people' && (
          <>
            {b.heading && <h2>{b.heading}</h2>}
            <ul className="kkx-people">
              {(b.faces ?? []).map((p, i) => (
                <li key={i}>
                  {p.shot ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.shot.url} alt={p.shot.alt && p.shot.alt !== 'Photo' ? p.shot.alt : p.name} loading="lazy" />
                  ) : (
                    <span className="kkx-face" aria-hidden="true">
                      {initials(p.name)}
                    </span>
                  )}
                  <b>{p.name}</b>
                  {p.role && <span>{p.role}</span>}
                </li>
              ))}
            </ul>
          </>
        )}
        {b.type === 'video' && embed && (
          <>
            {b.heading && <h2>{b.heading}</h2>}
            <div className="kkx-video">
              <iframe
                src={embed}
                title={b.heading || 'Video'}
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          </>
        )}
        {b.type === 'banner' && (
          <div className="kkx-banner">
            <div className="kkx-text">
              {b.heading && <h2>{b.heading}</h2>}
              <Paragraphs text={b.body} />
            </div>
            <Button b={b} />
          </div>
        )}
        {b.type === 'faq' && (
          <div className="kkx-faq">
            {b.heading && <h2>{b.heading}</h2>}
            {(b.items ?? []).map((i, n) => (
              <details key={n}>
                <summary>{i.q}</summary>
                <Paragraphs text={i.a} />
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

/** A page the church added, handed to a design's layout: the design draws its own menu and footer around it. */
export type OwnPageParts = { title: string; intro?: string; body: React.ReactNode }

/** The heading band at the top of an added page, in the design's dark color so a menu drawn over photos still reads. */
export function OwnHead({ title, intro }: { title: string; intro?: string }) {
  return (
    <header className="kkx kkx-head" data-kk-sec="top" data-kk-first="">
      <div className="kkx-in">
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
    </header>
  )
}
