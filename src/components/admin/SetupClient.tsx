'use client'

import React, { useMemo, useState } from 'react'
import { contrast, isHex, readable, textOn } from '../../churches/color'

type Service = { name: string; day: string; time: string }
type LookCard = { slug: string; name: string; tier: string; blurb: string; bg: string; main: string; accent: string; sample: string }
export type SetupStart = {
  demo: boolean
  done: boolean
  name: string
  short: string
  town: string
  look: string
  logo: string
  logoDark: string
  main: string
  accent: string
  street: string
  cityLine: string
  phone: string
  email: string
  givingLink: string
  services: Service[]
  headline1: string
  headline2: string
  lede: string
  about: string
  looks: LookCard[]
}

const STEPS = ['Your church', 'Design', 'Logo', 'Colors', 'Where and when', 'Homepage words'] as const

/** Saves one global through the dashboard's own API (the signed-in staff member's permissions apply). */
async function save(slug: string, data: Record<string, unknown>) {
  const res = await fetch(`/api/globals/${slug}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  if (!res.ok) {
    const j = await res.json().catch(() => null)
    throw new Error(j?.errors?.[0]?.message || `Could not save (${res.status}).`)
  }
}
/**
 * Logos straight from a designer are often huge. The site never shows one wider than a few hundred pixels,
 * and the host refuses uploads over about 4 MB, so big ones are scaled down in the browser first.
 * PNG keeps a clear background. SVG files are small already and pass through untouched.
 */
async function shrink(file: File): Promise<File> {
  if (file.type === 'image/svg+xml') return file
  try {
    const img = await createImageBitmap(file)
    const max = 1600
    const scale = Math.min(1, max / Math.max(img.width, img.height))
    if (scale === 1 && file.size < 1_500_000) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.width * scale)
    canvas.height = Math.round(img.height * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'))
    return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.png', { type: 'image/png' }) : file
  } catch {
    return file
  }
}

async function upload(original: File, alt: string): Promise<string | number> {
  const file = await shrink(original)
  const body = new FormData()
  body.append('file', file)
  body.append('_payload', JSON.stringify({ alt, spot: 'library' }))
  const res = await fetch('/api/media', { method: 'POST', credentials: 'include', body })
  const j = await res.json().catch(() => null)
  if (!res.ok || !j?.doc?.id) throw new Error('That logo could not be uploaded.')
  return j.doc.id
}

export function SetupClient({ start, admin }: { start: SetupStart; admin: string }) {
  const [step, setStep] = useState(0)
  const [a, setA] = useState(start)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [darkFile, setDarkFile] = useState<File | null>(null)
  const [ownColors, setOwnColors] = useState(Boolean(start.main || start.accent))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [finished, setFinished] = useState(false)
  const [logoMissed, setLogoMissed] = useState(false)

  const set = <K extends keyof SetupStart>(k: K, v: SetupStart[K]) => setA((p) => ({ ...p, [k]: v }))
  const look = a.looks.find((l) => l.slug === a.look) ?? a.looks[0]
  const logoUrl = useMemo(() => (logoFile ? URL.createObjectURL(logoFile) : a.logo), [logoFile, a.logo])
  const darkUrl = useMemo(() => (darkFile ? URL.createObjectURL(darkFile) : a.logoDark), [darkFile, a.logoDark])

  // What the site will actually use: the church's pick, or the design's own color.
  const main = ownColors && isHex(a.main) ? a.main : look.main
  const accent = ownColors && isHex(a.accent) ? a.accent : look.accent
  const linkColor = readable(main, look.bg)
  const adjusted = ownColors && isHex(a.main) && linkColor.toUpperCase() !== a.main.toUpperCase()

  const problem = (): string => {
    if (step === 0 && !a.name.trim()) return 'Add your church’s name to continue.'
    if (step === 3 && ownColors && ((a.main && !isHex(a.main)) || (a.accent && !isHex(a.accent)))) return 'Colors need a six-digit code, like #5B3FD9.'
    if (step === 4 && a.services.some((s) => s.name.trim() && !s.time.trim())) return 'Add a time for each service, or remove the empty one.'
    return ''
  }
  const next = () => {
    const p = problem()
    setError(p)
    if (!p) setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  async function finish() {
    const p = problem()
    if (p) return setError(p)
    setBusy(true)
    setError('')
    try {
      const name = a.name.trim()
      const brand: Record<string, unknown> = {
        setupDone: true,
        name,
        short: a.short.trim() || undefined,
        town: a.town.trim(),
        main: ownColors && isHex(a.main) ? a.main.toUpperCase() : null,
        accent: ownColors && isHex(a.accent) ? a.accent.toUpperCase() : null,
        headline1: a.headline1.trim(),
        headline2: a.headline2.trim(),
        lede: a.lede.trim(),
        about: a.about.trim(),
      }
      // A logo that won't upload shouldn't lose the rest of the answers: finish without it and say so.
      let missed = false
      for (const [key, file, alt] of [['logo', logoFile, `${name} logo`], ['logoDark', darkFile, `${name} logo for dark backgrounds`]] as const) {
        if (!file) continue
        try {
          brand[key] = await upload(file, alt)
        } catch {
          missed = true
        }
      }
      setLogoMissed(missed)
      // Service times and contact first, so the design switch and the brand land on a complete site.
      await save('church-info', {
        look: a.look,
        services: a.services.filter((s) => s.name.trim() && s.time.trim()).map((s) => ({ name: s.name.trim(), day: s.day.trim(), time: s.time.trim() })),
        street: a.street.trim(),
        cityLine: a.cityLine.trim(),
        phone: a.phone.trim(),
        email: a.email.trim(),
        givingLink: a.givingLink.trim(),
      })
      await save('brand', brand)
      setFinished(true)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (finished) {
    return (
      <div className="ch-setup__done">
        <p className="ch-setup__kicker">All set</p>
        <h1>{a.name.trim()} is ready.</h1>
        <p>
          Your name, logo, colors and service times are on every page, every form and this dashboard. The photos, events and sermons are samples:
          replace them with your own from the menu on the left.
        </p>
        {logoMissed && (
          <p className="ch-setup__error" role="alert" style={{ marginTop: 0 }}>
            Everything was saved except your logo, which could not be uploaded. Your name shows in text for now. Try adding the logo again under Website →
            Brand &amp; Church Details, using a PNG or JPG under 4 MB.
          </p>
        )}
        <div className="ch-setup__row">
          <a className="ch-btn" href="/?look=site" target="_blank" rel="noopener">
            See your website
          </a>
          <a className="ch-btn ch-btn--line" href={admin}>
            Go to the dashboard
          </a>
        </div>
        <p className="ch-setup__fine">
          Change any of this later under Website → Brand &amp; Church Details and Service Times &amp; Contact.
          {a.demo && ' This is the demo, so your answers are cleared when it resets overnight.'}
        </p>
      </div>
    )
  }

  const field = (label: string, key: keyof SetupStart, props: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) => (
    <label className="ch-setup__field">
      <span>{label}</span>
      <input type="text" value={String(a[key] ?? '')} onChange={(e) => set(key, e.target.value as never)} {...props} />
      {hint && <small>{hint}</small>}
    </label>
  )

  return (
    <div className="ch-setup__in">
      <header className="ch-setup__head">
        <p className="ch-setup__kicker">
          Step {step + 1} of {STEPS.length}
        </p>
        <h1>{['Tell us about your church', 'Pick your design', 'Add your logo', 'Choose your colors', 'Where and when you meet', 'Words for your homepage'][step]}</h1>
        <ol className="ch-setup__steps" aria-label="Setup steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? 'is-on' : i < step ? 'is-done' : ''}>
              <button type="button" onClick={() => i < step && setStep(i)} disabled={i > step} aria-current={i === step ? 'step' : undefined}>
                {s}
              </button>
            </li>
          ))}
        </ol>
      </header>

      <div className="ch-setup__body">
        {step === 0 && (
          <div className="ch-setup__grid">
            {field('Church name', 'name', { placeholder: 'Grace Community Church', autoFocus: true })}
            {field('Short name', 'short', { placeholder: 'Grace Community' }, 'How people say it. Leave empty and we’ll shorten the full name.')}
            {field('Town or city', 'town', { placeholder: 'Annapolis' })}
          </div>
        )}

        {step === 1 && (
          <>
            <p className="ch-setup__lead">Every design shows the same content, so you can switch later without losing anything.</p>
            <div className="ch-setup__looks" role="radiogroup" aria-label="Design">
              {a.looks.map((l) => (
                <div key={l.slug} className={l.slug === a.look ? 'is-on' : ''}>
                  <button type="button" role="radio" aria-checked={l.slug === a.look} onClick={() => set('look', l.slug)}>
                    <span className="ch-setup__swatch" style={{ background: l.bg }}>
                      <i style={{ background: l.main }} />
                      <i style={{ background: l.accent }} />
                    </span>
                    <b>{l.name}</b>
                    <small>{l.blurb}</small>
                  </button>
                  <a href={`/look/${l.slug}`} target="_blank" rel="noopener">
                    See the sample
                  </a>
                </div>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className="ch-setup__lead">A PNG with a clear background works best. No logo yet? Skip this and your name shows in text.</p>
            <div className="ch-setup__grid ch-setup__grid--2">
              <label className="ch-setup__drop">
                <span>Logo for light backgrounds</span>
                <div className="ch-setup__chip" style={{ background: '#FFFFFF' }}>
                  {logoUrl ? <img src={logoUrl} alt="Your logo on a light background" /> : <em>Choose a file</em>}
                </div>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} />
              </label>
              <label className="ch-setup__drop">
                <span>Logo for dark backgrounds (optional)</span>
                <div className="ch-setup__chip" style={{ background: '#1C1633' }}>
                  {darkUrl ? <img src={darkUrl} alt="Your logo on a dark background" /> : logoUrl ? <img src={logoUrl} alt="Your main logo on a dark background" /> : <em style={{ color: '#fff' }}>Choose a file</em>}
                </div>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => setDarkFile(e.target.files?.[0] ?? null)} />
                <small>
                  {darkUrl
                    ? 'This version is used on dark footers and dark menu bars.'
                    : logoUrl
                      ? 'This is your main logo on a dark background. If it disappears, add a white or light version here. Without one, dark areas show your name in text.'
                      : 'A white or light version of your logo.'}
                </small>
              </label>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="ch-setup__choice" role="radiogroup" aria-label="Colors">
              <button type="button" role="radio" aria-checked={!ownColors} className={!ownColors ? 'is-on' : ''} onClick={() => setOwnColors(false)}>
                <b>Keep the {look.name} colors</b>
                <small>Already checked for easy reading.</small>
              </button>
              <button type="button" role="radio" aria-checked={ownColors} className={ownColors ? 'is-on' : ''} onClick={() => setOwnColors(true)}>
                <b>Use our church’s colors</b>
                <small>Pick a main color and an accent.</small>
              </button>
            </div>
            {ownColors && (
              <div className="ch-setup__grid ch-setup__grid--2">
                {(['main', 'accent'] as const).map((k) => (
                  <label key={k} className="ch-setup__field ch-setup__color">
                    <span>{k === 'main' ? 'Main color (buttons and links)' : 'Accent color (highlights)'}</span>
                    <div>
                      <input type="color" value={isHex(a[k]) ? a[k] : k === 'main' ? look.main : look.accent} onChange={(e) => set(k, e.target.value.toUpperCase())} aria-label={`${k} color picker`} />
                      <input type="text" value={a[k]} placeholder={k === 'main' ? look.main : look.accent} onChange={(e) => set(k, e.target.value.trim())} />
                    </div>
                  </label>
                ))}
              </div>
            )}
            <div className="ch-setup__preview" style={{ background: look.bg }}>
              <span style={{ background: main, color: textOn(main) }}>Plan your visit</span>
              <span style={{ background: accent, color: textOn(accent) }}>This Sunday</span>
              <u style={{ color: linkColor }}>Meet our pastors</u>
            </div>
            <p className="ch-setup__fine">
              {adjusted
                ? `Your main color is hard to read as text on this design’s background (contrast ${contrast(a.main, look.bg).toFixed(1)}, and 4.5 is the minimum), so links use a deeper shade of it. Buttons keep your exact color.`
                : 'Button text switches between dark and white by itself so it always reads.'}
            </p>
          </>
        )}

        {step === 4 && (
          <>
            <div className="ch-setup__grid ch-setup__grid--2">
              {field('Street address', 'street', { placeholder: '120 Main Street' })}
              {field('City, State ZIP', 'cityLine', { placeholder: 'Annapolis, MD 21401' })}
              {field('Phone', 'phone', { placeholder: '(410) 555-0100', inputMode: 'tel' })}
              {field('Office email', 'email', { placeholder: 'office@yourchurch.org', inputMode: 'email' })}
            </div>
            <h2 className="ch-setup__h2">Service times</h2>
            {a.services.map((s, i) => (
              <div key={i} className="ch-setup__svc">
                {(['name', 'day', 'time'] as const).map((k) => (
                  <input
                    key={k}
                    type="text"
                    aria-label={`Service ${i + 1} ${k}`}
                    placeholder={{ name: 'Sunday Worship', day: 'Sunday', time: '10:00 AM' }[k]}
                    value={s[k]}
                    onChange={(e) => set('services', a.services.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))}
                  />
                ))}
                <button type="button" aria-label={`Remove service ${i + 1}`} onClick={() => set('services', a.services.filter((_, j) => j !== i))} disabled={a.services.length === 1}>
                  ×
                </button>
              </div>
            ))}
            <button type="button" className="ch-setup__add" onClick={() => set('services', [...a.services, { name: '', day: '', time: '' }])}>
              + Add another service
            </button>
            {field('Online giving link (optional)', 'givingLink', { placeholder: 'https://', inputMode: 'url' }, 'Paste the link to the giving page you already use. It becomes the Give button.')}
          </>
        )}

        {step === 5 && (
          <>
            <p className="ch-setup__lead">All optional. Leave these empty and the design’s sample wording stays until you write your own.</p>
            <div className="ch-setup__grid ch-setup__grid--2">
              {field('Headline, first line', 'headline1', { placeholder: 'Deep roots.' })}
              {field('Headline, second line', 'headline2', { placeholder: 'Open doors.' })}
            </div>
            <label className="ch-setup__field">
              <span>One or two sentences under the headline</span>
              <textarea rows={2} value={a.lede} onChange={(e) => set('lede', e.target.value)} placeholder="A church family in Annapolis for people who are curious, tired, hopeful or all three." />
            </label>
            <label className="ch-setup__field">
              <span>About your church</span>
              <textarea rows={5} value={a.about} onChange={(e) => set('about', e.target.value)} placeholder="One or two short paragraphs. Leave a blank line between them." />
            </label>
          </>
        )}
      </div>

      {error && (
        <p className="ch-setup__error" role="alert">
          {error}
        </p>
      )}
      <footer className="ch-setup__foot">
        {step > 0 ? (
          <button type="button" className="ch-btn ch-btn--line" onClick={() => (setError(''), setStep(step - 1))} disabled={busy}>
            Back
          </button>
        ) : (
          <a className="ch-setup__skip" href={admin}>
            Do this later
          </a>
        )}
        {step < STEPS.length - 1 ? (
          <button type="button" className="ch-btn" onClick={next}>
            Continue
          </button>
        ) : (
          <button type="button" className="ch-btn" onClick={finish} disabled={busy}>
            {busy ? 'Saving…' : 'Finish and build my site'}
          </button>
        )}
      </footer>
    </div>
  )
}
