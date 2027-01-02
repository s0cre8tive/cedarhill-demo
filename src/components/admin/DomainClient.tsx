'use client'
import React, { useEffect, useRef, useState } from 'react'
import type { DomainState, NameLook, SiteDomain } from '../../lib/domain'

type Look = NameLook
const OWNER = [
  ['first', 'First name', 'given-name'],
  ['last', 'Last name', 'family-name'],
  ['email', 'Email', 'email'],
  ['phone', 'Phone', 'tel'],
  ['street', 'Street address', 'street-address'],
  ['city', 'City', 'address-level2'],
  ['state', 'State', 'address-level1'],
  ['zip', 'ZIP code', 'postal-code'],
] as const
const usd = (n: number) => `$${n.toFixed(2)}`
/** What the church pays for a name, after the part its plan covers. */
const cost = (l: NameLook) => {
  const first = l.pay ?? 0
  const later = l.payRenews ?? first
  if (first === later) return `${usd(first)} a year`
  if (first === 0) return `free the first year, then ${usd(later)} a year`
  if (later === 0) return `${usd(first)} the first year, then included in your plan`
  return `${usd(first)} the first year, then ${usd(later)} a year`
}
type Answer = { domains?: SiteDomain[]; address?: string | null; secure?: boolean; rebuilding?: boolean; error?: string; looks?: Look[]; sent?: boolean; sample?: boolean; confirm?: boolean; name?: string }
const post = async (path: string, body: unknown) => {
  const r = await fetch(path, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => null)
  return { ok: r.ok, j: (j ?? {}) as Answer }
}

/** Where to find the DNS settings at the companies churches most often buy a domain from. */
const WHERE = [
  ['GoDaddy', 'My Products, then “DNS” beside your domain.'],
  ['Namecheap', 'Domain List, then “Manage”, then the “Advanced DNS” tab.'],
  ['Squarespace Domains', 'Domains, pick your domain, then “DNS Settings”.'],
  ['Cloudflare', 'Pick your domain, then “DNS”, then “Records”. Set the little cloud to “DNS only” (grey).'],
  ['Network Solutions', 'Domain Names, then “Manage”, then “Advanced Tools” and “Manage Advanced DNS Records”.'],
] as const

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="ch-dom__copy"
      aria-label={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setDone(true)
          window.setTimeout(() => setDone(false), 2500)
        } catch {
          // Some browsers refuse to copy by script: the value beside the button can be selected by hand.
        }
      }}
    >
      {done ? 'Copied' : 'Copy'}
    </button>
  )
}

/** "Your website address": connect a domain the church has, or ask Kingdom Kit for a new one. */
export function DomainClient({ start, address, mail }: { start: DomainState; address: string; mail: string }) {
  const demo = start.mode === 'demo'
  const [domains, setDomains] = useState<SiteDomain[]>(start.domains)
  const [secure, setSecure] = useState(start.secure)
  const [rebuilding, setRebuilding] = useState(Boolean(start.rebuilding))
  const [path, setPath] = useState<'have' | 'need'>('have')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState(start.error ?? '')
  const [replace, setReplace] = useState('')
  const [wish, setWish] = useState(['', '', ''])
  const [looks, setLooks] = useState<Look[]>([])
  const [sent, setSent] = useState<'no' | 'yes' | 'sample'>('no')
  const [pick, setPick] = useState('')
  const [owner, setOwner] = useState<Record<string, string>>({})
  const open = looks.filter((l) => l.free === true)
  const chosen = open.find((l) => l.name === pick) ?? (open.length === 1 ? open[0] : undefined)
  const main = domains.find((d) => !d.redirectsTo) ?? domains[0]
  const connected = domains.length > 0 && domains.every((d) => d.live)
  const stage: 'none' | 'waiting' | 'connected' | 'secure' = !main ? 'none' : !connected ? 'waiting' : secure ? 'secure' : 'connected'
  const canConnect = start.mode === 'demo' || (start.mode === 'live' && start.published)

  const take = (j: Answer) => {
    if (j.domains) setDomains(j.domains)
    if (typeof j.secure === 'boolean') setSecure(j.secure)
    if (j.rebuilding) setRebuilding(true)
  }
  const run = async (action: 'add' | 'check' | 'remove', domain?: string, sure = false) => {
    setBusy(action)
    setNote('')
    const { ok, j } = await post('/api/site-domain', { action, domain, sure })
    if (j.confirm) setReplace(j.name || domain || '')
    else {
      setReplace('')
      if (!ok || j.error) setNote(j.error || 'That did not work. Please try again.')
      take(j)
      if (action === 'remove') {
        setSecure(false)
        setRebuilding(false)
      }
    }
    setBusy('')
  }

  // The status checks by itself. On a church's own site it asks every 20 seconds while it is waiting or the
  // padlock is not on yet. On the demo it walks through the same three steps on a timer, so the whole flow can be seen.
  const quiet = useRef(false)
  useEffect(() => {
    if (stage === 'none' || stage === 'secure') return
    if (demo) {
      const t = window.setTimeout(() => {
        if (stage === 'waiting') setDomains((d) => d.map((x) => ({ ...x, live: true })))
        else setSecure(true)
      }, stage === 'waiting' ? 8000 : 5000)
      return () => window.clearTimeout(t)
    }
    const t = window.setInterval(async () => {
      if (quiet.current) return
      quiet.current = true
      const { j } = await post('/api/site-domain', { action: 'check' })
      take(j)
      quiet.current = false
    }, 20000)
    return () => window.clearInterval(t)
  }, [stage, demo])

  const STATUS = { none: 'Using your Kingdom Kit address', waiting: 'Waiting for your change to show up', connected: 'Connected', secure: 'Secure (the padlock is on)' }[stage]

  return (
    <div className="ch-dom">
      <section className={`ch-dom__now is-${stage}`}>
        <p className="ch-conn__state" role="status" aria-live="polite">
          {STATUS}
        </p>
        <h2>{main ? main.name : address || 'Your Kingdom Kit address'}</h2>
        <p>
          {stage === 'secure'
            ? `Your site is live at ${main.name}. Both ${main.name} and www.${main.name} work, and your first address sends visitors here.`
            : stage === 'connected'
              ? 'Your address now points to your site. The padlock is being switched on, which takes a few minutes.'
              : stage === 'waiting'
                ? 'Add the two lines below where you bought this address. This page checks by itself. It can take from a few minutes to a day to show up.'
                : 'Your site works at this address today. Connect your own below whenever you are ready.'}
        </p>
        {main && (
          <ol className="ch-dom__steps" aria-label="Where this stands">
            <li className={stage === 'waiting' ? 'is-now' : 'is-done'}>Waiting for your change to show up</li>
            <li className={stage === 'connected' ? 'is-now' : stage === 'secure' ? 'is-done' : ''}>Connected</li>
            <li className={stage === 'secure' ? 'is-done' : ''}>Secure (the padlock is on)</li>
          </ol>
        )}
        {rebuilding && stage !== 'waiting' && <p className="ch-dom__fine">Your emails, QR codes and feeds are switching to the new address. That takes about five minutes.</p>}
      </section>

      {demo && <p className="ch-dom__demo">This is the shared demo, so nothing is really connected or sent here. Try it: the steps are the same on a church’s own site.</p>}
      {start.mode === 'ask' && (
        <p className="ch-dom__demo">
          Your site was set up by hand, so we connect your address for you. Email <a href={`mailto:${mail}?subject=Connect%20our%20website%20address`}>{mail}</a> with the address you own, or use “I need one” below.
        </p>
      )}
      {start.mode === 'live' && !start.published && !main && <p className="ch-dom__demo">Publish your site first. That way you can see it working before your own address points to it. The Publish button is on your dashboard home.</p>}

      {main ? (
        <section className="ch-dom__card">
          <h2>{connected ? `The two lines for ${main.name}` : `Add these two lines where you bought ${main.name}`}</h2>
          <p className="ch-dom__mail">Your church email keeps working. These steps do not touch your email.</p>
          {!connected && <p>Sign in to the company you bought it from and find “DNS” or “DNS records”. Add each line below. If a line with the same Type and Name is already there, change it to match.</p>}
          <div className="ch-dom__table" role="table" aria-label="Lines to add">
            <div role="row" className="ch-dom__row ch-dom__row--head">
              <span role="columnheader">Type</span>
              <span role="columnheader">Name</span>
              <span role="columnheader">Value</span>
              <span role="columnheader">In place?</span>
            </div>
            {domains.flatMap((d) =>
              d.records.map((r, i) => (
                <div role="row" className="ch-dom__row" key={`${d.name}-${i}`}>
                  <span role="cell" data-label="Type">
                    {r.type}
                  </span>
                  <span role="cell" data-label="Name">
                    <code>{r.host}</code>
                    <Copy text={r.host} label={`the name ${r.host}`} />
                  </span>
                  <span role="cell" data-label="Value">
                    <code>{r.value}</code>
                    <Copy text={r.value} label={`the value ${r.value}`} />
                  </span>
                  <span role="cell" data-label="In place?" className={d.live ? 'is-yes' : ''}>
                    {d.live ? '✓ Yes' : 'Not yet'}
                  </span>
                </div>
              )),
            )}
          </div>
          <p className="ch-dom__fine">Name “@” means the address itself. Some companies ask you to leave Name empty for that. Do not change your nameservers, and leave any “MX” lines as they are.</p>
          {!connected && (
            <details className="ch-dom__where">
              <summary>Where do I find DNS settings?</summary>
              <ul>
                {WHERE.map(([who, how]) => (
                  <li key={who}>
                    <b>{who}:</b> {how}
                  </li>
                ))}
              </ul>
              <p className="ch-dom__fine">Bought it somewhere else? Search that company’s help for “DNS records”, or email {mail} and we will walk you through it.</p>
            </details>
          )}
          <div className="ch-dom__act">
            {!connected && (
              <button type="button" className="ch-btn" disabled={Boolean(busy)} onClick={() => (demo ? setDomains((d) => d.map((x) => ({ ...x, live: true }))) : run('check'))}>
                {busy === 'check' ? 'Checking…' : 'Check now'}
              </button>
            )}
            <button
              type="button"
              className="ch-btn ch-btn--line"
              disabled={Boolean(busy)}
              onClick={() => {
                if (demo) {
                  setDomains([])
                  setSecure(false)
                } else run('remove', main.name)
              }}
            >
              {busy === 'remove' ? 'Disconnecting…' : 'Disconnect'}
            </button>
          </div>
          <p className="ch-dom__fine">Disconnect takes your site back to its Kingdom Kit address. Your address stays yours.</p>
        </section>
      ) : (
        <section className="ch-dom__card">
          <div className="ch-dom__tabs" role="tablist" aria-label="Your website address">
            <button type="button" role="tab" aria-selected={path === 'have'} className={path === 'have' ? 'is-on' : ''} onClick={() => setPath('have')}>
              I already have one
            </button>
            <button type="button" role="tab" aria-selected={path === 'need'} className={path === 'need' ? 'is-on' : ''} onClick={() => setPath('need')}>
              I need one
            </button>
          </div>
          {path === 'have' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (canConnect) run('add', name)
              }}
            >
              <label htmlFor="ch-dom-name">Type the address you own</label>
              <div className="ch-dom__line">
                <input id="ch-dom-name" type="text" inputMode="url" autoComplete="off" placeholder="yourchurch.org" value={name} onChange={(e) => { setName(e.target.value); setReplace('') }} />
                <button type="submit" className="ch-btn" disabled={Boolean(busy) || !name.trim() || !canConnect}>
                  {busy === 'add' ? 'Connecting…' : 'Connect it'}
                </button>
              </div>
              {replace && (
                <div className="ch-dom__warn" role="alert">
                  <p>
                    <b>This will replace the website people see at this address today.</b> There is a website at {replace} now. Once you add the two lines, visitors will see your Kingdom Kit site there instead.
                  </p>
                  <div className="ch-dom__act">
                    <button type="button" className="ch-btn" disabled={Boolean(busy)} onClick={() => run('add', replace, true)}>
                      Yes, connect it
                    </button>
                    <button type="button" className="ch-btn ch-btn--line" onClick={() => setReplace('')}>
                      Not yet
                    </button>
                  </div>
                </div>
              )}
              <p className="ch-dom__mail">Your church email keeps working. These steps do not touch your email.</p>
              <p className="ch-dom__fine">Your address stays yours and stays where you bought it. You add two lines there, and we show you exactly what they are.</p>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                look(false)
              }}
            >
              <p>Type up to three names you would like. We show which are available. Most addresses are included in your plan. For a pricier one, your plan covers part and you pay the rest.</p>
              {wish.map((w, i) => {
                const l = looks.find((x) => x.name === w.trim().toLowerCase().replace(/^www\./, ''))
                return (
                  <div className="ch-dom__line" key={i}>
                    <input type="text" inputMode="url" autoComplete="off" aria-label={`Choice ${i + 1}`} placeholder={['yourchurch.org', 'yourchurch.church', 'yourchurchcity.com'][i]} value={w} onChange={(e) => { setWish(wish.map((x, j) => (j === i ? e.target.value : x))); setSent('no') }} />
                    {l && (
                      <span className={`ch-dom__look${l.free ? ' is-yes' : ''}`}>
                        {l.free === true
                          ? `✓ Available${l.included ? ' · included in your plan' : l.pay !== undefined ? ` · ${cost(l)}` : ''}`
                          : l.free === false
                            ? 'Taken'
                            : 'Could not check'}
                      </span>
                    )}
                  </div>
                )
              })}
              <div className="ch-dom__act">
                <button type="submit" className="ch-btn" disabled={Boolean(busy) || !wish.some((w) => w.trim())}>
                  {busy === 'look' ? 'Checking…' : 'Check these names'}
                </button>
              </div>
              {open.length > 0 && (
                <fieldset className="ch-dom__own">
                  <legend>Which one do you want?</legend>
                  {open.map((l) => (
                    <label key={l.name} className="ch-dom__pick">
                      <input type="radio" name="ch-dom-pick" checked={chosen?.name === l.name} onChange={() => setPick(l.name)} />
                      <span>
                        <b>{l.name}</b> · {l.included ? 'included in your plan' : l.pay !== undefined ? cost(l) : 'we will confirm the cost'}
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
              {chosen && (
                <fieldset className="ch-dom__own">
                  <legend>Who should own this address?</legend>
                  <p className="ch-dom__fine">An address has to be registered to a real person or church, with a real mailing address. It is registered in this name, so it is yours to keep.</p>
                  <div className="ch-dom__grid">
                    {OWNER.map(([k, label, auto]) => (
                      <label key={k}>
                        {label}
                        <input type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'} autoComplete={auto} value={owner[k] ?? ''} onChange={(e) => setOwner({ ...owner, [k]: e.target.value })} />
                      </label>
                    ))}
                  </div>
                  <div className="ch-dom__act">
                    <button type="button" className="ch-btn" disabled={Boolean(busy) || sent !== 'no'} onClick={() => look(true)}>
                      {busy === 'send' ? 'Sending…' : sent === 'no' ? `Ask for ${chosen.name}` : 'Sent'}
                    </button>
                  </div>
                </fieldset>
              )}
              {sent === 'yes' && <p className="ch-dom__ok">Sent. We will register it in your church’s name and connect it for you, and write to you when it is live. Nothing is charged without your yes.</p>}
              {sent === 'sample' && <p className="ch-dom__ok">On a church’s own site, this sends your choice to Kingdom Kit. We register it in your church’s name and connect it for you.</p>}
              <p className="ch-dom__fine">Nothing is bought or charged from this screen. Prices can change until the name is registered.</p>
            </form>
          )}
        </section>
      )}
      {note && (
        <p role="alert" className="ch-dom__note">
          {note}
        </p>
      )}
    </div>
  )

  async function look(send: boolean) {
    setBusy(send ? 'send' : 'look')
    setNote('')
    const { ok, j } = await post('/api/domain-wish', { names: wish, send, pick: chosen?.name, owner })
    if (j.looks) setLooks(j.looks)
    if (!ok || j.error) setNote(j.error || 'That did not work. Please try again.')
    else if (send) setSent(j.sample ? 'sample' : j.sent ? 'yes' : 'no')
    setBusy('')
  }
}
