'use client'

import React from 'react'
import { useField, useFormFields } from '@payloadcms/ui'
import type { DesignDefaults } from '../../looks/designDefaults'

type Font = { label: string; css: string; google: string; kind?: string }
type Props = { defaults: DesignDefaults; fonts: Record<string, Font>; offered: { head: string[]; body: string[] } }
type ColorKey = keyof DesignDefaults['colors']

const isHex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim())
/** Dark or white lettering, whichever reads on this color. */
const onColor = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  // Contrast against white, and against the dashboard's ink (luminance about 0.008).
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.058 ? '#FFFFFF' : '#16112B'
}

const SWATCHES: { key: ColorKey; label: string; use: string }[] = [
  { key: 'main', label: 'Main', use: 'Buttons and links' },
  { key: 'accent', label: 'Accent', use: 'Highlights' },
  { key: 'bg', label: 'Background', use: 'Behind the page' },
  { key: 'ink', label: 'Text', use: 'Headings and paragraphs' },
  { key: 'dark', label: 'Dark sections', use: 'Deep panels and footer' },
]
const small = { fontSize: 12, lineHeight: 1.35, color: '#5A5470' } as const

/** One color: a chip that opens the color picker, its code, and whether it is the church's or the design's. */
function Swatch({ path, label, use, fallback, design }: { path: ColorKey; label: string; use: string; fallback: string; design: string }) {
  const { value, setValue } = useField<string>({ path })
  const own = isHex(value)
  const hex = (own ? value.trim() : fallback).toUpperCase()
  return (
    <div style={{ display: 'grid', gap: 6, alignContent: 'start' }}>
      <label style={{ position: 'relative', display: 'block', height: 64, borderRadius: 12, background: hex, boxShadow: 'inset 0 0 0 1px rgba(22,17,43,.18)', cursor: 'pointer' }}>
        <span style={{ position: 'absolute', left: 10, bottom: 8, fontSize: 12, fontWeight: 700, color: onColor(hex) }}>{hex}</span>
        <input
          type="color"
          value={hex}
          onChange={(e) => setValue(e.target.value.toUpperCase())}
          aria-label={`Pick the ${label.toLowerCase()} color`}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
        />
      </label>
      <strong style={{ fontSize: 14 }}>{label}</strong>
      <span style={small}>{use}</span>
      <span style={small}>{own ? 'Your color' : `From the ${design} design`}</span>
      {own && (
        <button type="button" onClick={() => setValue('')} style={{ ...small, justifySelf: 'start', padding: 0, border: 0, background: 'none', textDecoration: 'underline', cursor: 'pointer' }}>
          Use the design’s color
        </button>
      )}
    </div>
  )
}

/** One font: a large sample of the font in use, then every font the design offers, each drawn in its own typeface. */
function FontPicker({ path, title, sample, current, own, choices, fonts, design, designFace }: {
  path: 'fontHead' | 'fontBody'
  title: string
  sample: string
  current: { label: string; css: string }
  own: string | null
  choices: string[]
  fonts: Record<string, Font>
  design: string
  designFace: { label: string; css: string }
}) {
  const { setValue } = useField<string | null>({ path })
  const chip = (on: boolean, css: string) =>
    ({
      fontFamily: css,
      fontSize: 16,
      lineHeight: 1.2,
      padding: '8px 12px',
      borderRadius: 10,
      border: 0,
      cursor: 'pointer',
      color: '#16112B',
      background: on ? '#EEEAFE' : '#fff',
      boxShadow: on ? 'inset 0 0 0 2px #5B3FD9' : 'inset 0 0 0 1px rgba(22,17,43,.2)',
    }) as const
  return (
    <div style={{ borderRadius: 12, boxShadow: 'inset 0 0 0 1px rgba(22,17,43,.12)', padding: 16, background: '#fff', display: 'grid', gap: 10, alignContent: 'start' }}>
      <div>
        <span style={small}>{title} · {own ? 'your choice' : `from the ${design} design`}</span>
        <div aria-live="polite" style={{ fontFamily: current.css, fontSize: 30, lineHeight: 1.1, margin: '6px 0 4px', color: '#16112B' }}>{current.label}</div>
        <div style={{ fontFamily: current.css, fontSize: path === 'fontHead' ? 18 : 16, color: '#16112B' }}>{sample}</div>
      </div>
      <div role="group" aria-label={`Choose the ${title.toLowerCase()}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" aria-pressed={!own} onClick={() => setValue(null)} style={chip(!own, designFace.css)}>
          {designFace.label} <span style={{ ...small, fontFamily: 'inherit' }}>({design}’s own)</span>
        </button>
        {choices.map((k) => (
          <button key={k} type="button" aria-pressed={own === k} onClick={() => setValue(k)} style={chip(own === k, fonts[k].css)}>
            {fonts[k].label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function BrandPaletteClient({ defaults, fonts, offered }: Props) {
  const form = useFormFields(([f]) => ({
    main: f?.main?.value,
    accent: f?.accent?.value,
    bg: f?.bg?.value,
    ink: f?.ink?.value,
    dark: f?.dark?.value,
    head: f?.fontHead?.value,
    body: f?.fontBody?.value,
    name: f?.short?.value || f?.name?.value,
    headline: f?.headline1?.value,
  }))
  const c = Object.fromEntries(SWATCHES.map(({ key }) => [key, (isHex(form[key]) ? form[key].trim() : defaults.colors[key]).toUpperCase()])) as Record<ColorKey, string>

  // A font the design does not offer is set aside on the website, so the sample shows the design's own.
  const pick = (v: unknown, list: string[]) => (typeof v === 'string' && fonts[v] && list.includes(v) ? v : null)
  const headKey = pick(form.head, offered.head)
  // The pairing rule: under a serif heading, the only serif text font offered is that same one.
  const bodies = offered.body.filter((k) => !(headKey && fonts[headKey].kind === 'serif' && fonts[k]?.kind === 'serif' && k !== headKey))
  const bodyKey = pick(form.body, bodies)
  const head = headKey ? fonts[headKey] : defaults.fonts.head
  const body = bodyKey ? fonts[bodyKey] : defaults.fonts.body
  const setAside = [form.head, form.body].filter((v, i) => typeof v === 'string' && v && !(i ? bodyKey : headKey)).map((v) => fonts[String(v)]?.label ?? String(v))
  // Every font on offer is loaded, so each choice can be shown in its own typeface before it is picked.
  const offeredAll = [...new Set([...offered.head, ...offered.body])].filter((k) => fonts[k])
  const href = offeredAll.length ? `https://fonts.googleapis.com/css2?${offeredAll.map((k) => `family=${fonts[k].google}`).join('&')}&display=swap` : ''
  const church = typeof form.name === 'string' && form.name ? form.name : 'your church'
  const headline = typeof form.headline === 'string' && form.headline ? form.headline : `Welcome to ${church}`

  return (
    <div style={{ display: 'grid', gap: 18, marginBottom: 22 }}>
      {defaults.fonts.href && <link rel="stylesheet" href={defaults.fonts.href} />}
      {href && <link rel="stylesheet" href={href} />}

      <div>
        <strong style={{ fontSize: 15 }}>Your color palette</strong>
        <p style={{ ...small, margin: '2px 0 12px' }}>What the website is using now. Click a color to change it, or type a code in the boxes below. Nothing changes on the site until you press Save.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(128px, 1fr))', gap: 14 }}>
          {SWATCHES.map((s) => (
            <Swatch key={s.key} path={s.key} label={s.label} use={s.use} fallback={defaults.colors[s.key]} design={defaults.design} />
          ))}
        </div>
      </div>

      <div>
        <strong style={{ fontSize: 15 }}>Your fonts</strong>
        <p style={{ ...small, margin: '2px 0 0' }}>Each choice is shown in its own typeface. Click one to try it; the samples here change right away, and the website changes when you press Save.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14, marginTop: 10 }}>
          <FontPicker path="fontHead" title="Heading font" sample="ABCDEFG abcdefg 123" current={head} own={headKey} choices={offered.head} fonts={fonts} design={defaults.design} designFace={defaults.fonts.head} />
          <FontPicker path="fontBody" title="Text font" sample="Paragraphs, menus and buttons look like this." current={body} own={bodyKey} choices={bodies} fonts={fonts} design={defaults.design} designFace={defaults.fonts.body} />
        </div>
        {setAside.length > 0 && (
          <p style={{ ...small, margin: '8px 0 0' }}>
            {setAside.join(' and ')} {setAside.length > 1 ? 'are' : 'is'} not offered with the {defaults.design} design, so the website keeps the design’s own font there.
          </p>
        )}
      </div>

      <div>
        <strong style={{ fontSize: 15 }}>How they look together</strong>
        <div style={{ marginTop: 10, borderRadius: 12, overflow: 'hidden', boxShadow: 'inset 0 0 0 1px rgba(22,17,43,.12)' }}>
          <div style={{ background: c.bg, color: c.ink, padding: '22px 20px', display: 'grid', gap: 10 }}>
            <div style={{ fontFamily: head.css, fontSize: 28, lineHeight: 1.1, textTransform: 'uppercase' }}>{headline}</div>
            <div style={{ fontFamily: body.css, fontSize: 15, maxWidth: 520 }}>This is how a paragraph reads on your page, in your text font and text color.</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, fontFamily: body.css, fontSize: 14, fontWeight: 700 }}>
              <span style={{ background: c.main, color: onColor(c.main), padding: '10px 16px', borderRadius: 8 }}>Plan your visit</span>
              <span style={{ background: c.accent, color: onColor(c.accent), padding: '10px 16px', borderRadius: 8 }}>This Sunday</span>
              <span style={{ color: c.main, textDecoration: 'underline' }}>Meet our pastors</span>
            </div>
          </div>
          <div style={{ background: c.dark, color: onColor(c.dark), padding: '14px 20px', fontFamily: body.css, fontSize: 14 }}>Dark sections and the footer use this color.</div>
        </div>
        <p style={{ ...small, margin: '8px 0 0' }}>A sample only. On the website, a color that would be hard to read is adjusted so text stays legible.</p>
      </div>
    </div>
  )
}
