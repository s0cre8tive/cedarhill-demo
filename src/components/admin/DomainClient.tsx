'use client'
import React, { useState } from 'react'
import type { DomainState, SiteDomain } from '../../lib/domain'

type Look = { name: string; free: boolean | null }
const post = async (path: string, body: unknown) => {
  const r = await fetch(path, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => null)
  return { ok: r.ok, j: (j ?? {}) as { domains?: SiteDomain[]; error?: string; looks?: Look[]; sent?: boolean; sample?: boolean } }
}

/** "Your web address": connect a domain the church has, or ask Kingdom Kit for a new one. */
export function DomainClient({ start, address, mail }: { start: DomainState; address: string; mail: string }) {
  const demo = start.mode === 'demo'
  const [domains, setDomains] = useState<SiteDomain[]>(start.domains)
  const [path, setPath] = useState<'have' | 'need'>('have')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState(start.error ?? '')
  const [wish, setWish] = useState(['', '', ''])
  const [looks, setLooks] = useState<Look[]>([])
  const [sent, setSent] = useState<'no' | 'yes' | 'sample'>('no')
  const main = domains.find((d) => !d.redirectsTo) ?? domains[0]
  const allLive = domains.length > 0 && domains.every((d) => d.live)

  const run = async (action: 'add' | 'check' | 'remove', domain?: string) => {
    setBusy(action)
    setNote('')
    const { ok, j } = await post('/api/site-domain', { action, domain })
    if (!ok || j.error) setNote(j.error || 'That did not work. Please try again.')
    if (j.domains) setDomains(j.domains)
    if (ok && action === 'check' && j.domains && !j.domains.every((d) => d.live)) setNote('Not yet. After you add the records it can take from a few minutes to a day to show up. Check again later.')
    setBusy('')
  }
  const look = async (send: boolean) => {
    setBusy(send ? 'send' : 'look')
    setNote('')
    const { ok, j } = await post('/api/domain-wish', { names: wish, send })
    if (j.looks) setLooks(j.looks)
    if (!ok || j.error) setNote(j.error || 'That did not work. Please try again.')
    else if (send) setSent(j.sample ? 'sample' : j.sent ? 'yes' : 'no')
    setBusy('')
  }

  return (
    <div className="ch-dom">
      <section className={`ch-dom__now${allLive ? ' is-live' : ''}`}>
        <p className="ch-conn__state">{allLive ? 'Live' : main ? 'Waiting for your records' : 'Using your Kingdom Kit address'}</p>
        <h2>{main ? main.name : address || 'Your Kingdom Kit address'}</h2>
        <p>
          {allLive
            ? 'Your site is live at your own address. The padlock (https) is taken care of for you.'
            : main
              ? 'Add the records below where you bought this address. Then press Check.'
              : 'Your site works at this address today. Connect your own below whenever you are ready.'}
        </p>
      </section>

      {demo && <p className="ch-dom__demo">This is the shared demo, so nothing is really connected or sent here. Try it: the steps are the same on a church’s own site.</p>}
      {start.mode === 'ask' && (
        <p className="ch-dom__demo">
          Your site was set up by hand, so we connect your address for you. Email <a href={`mailto:${mail}?subject=Connect%20our%20web%20address`}>{mail}</a> with the address you own, or use “I need one” below.
        </p>
      )}

      {main ? (
        <section className="ch-dom__card">
          <h2>Add these where you bought {main.name}</h2>
          <p>Sign in to the company you bought it from (GoDaddy, Namecheap, Squarespace, Google and so on) and find “DNS” or “DNS records”. Add each line below. If a line with the same Type and Name is already there, change it to match.</p>
          <div className="ch-dom__table" role="table" aria-label="Records to add">
            <div role="row" className="ch-dom__row ch-dom__row--head">
              <span role="columnheader">Type</span>
              <span role="columnheader">Name</span>
              <span role="columnheader">Value</span>
              <span role="columnheader">In place?</span>
            </div>
            {domains.flatMap((d) =>
              d.records.map((r, i) => (
                <div role="row" className="ch-dom__row" key={`${d.name}-${i}`}>
                  <span role="cell">{r.type}</span>
                  <span role="cell">
                    <code>{r.host}</code>
                  </span>
                  <span role="cell">
                    <code>{r.value}</code>
                  </span>
                  <span role="cell" className={d.live ? 'is-yes' : ''}>
                    {d.live ? '✓ Yes' : 'Not yet'}
                  </span>
                </div>
              )),
            )}
          </div>
          <p className="ch-dom__fine">Name “@” means the address itself. Some companies ask you to leave Name empty for that. Your email at this address is not touched: leave any “MX” lines as they are.</p>
          <div className="ch-dom__act">
            <button type="button" className="ch-btn" disabled={Boolean(busy)} onClick={() => (demo ? setNote('On a church’s own site, this checks your records and tells you when the address is live.') : run('check'))}>
              {busy === 'check' ? 'Checking…' : 'Check'}
            </button>
            <button type="button" className="ch-btn ch-btn--line" disabled={Boolean(busy)} onClick={() => run('remove', main.name)}>
              {busy === 'remove' ? 'Removing…' : 'Use a different address'}
            </button>
          </div>
        </section>
      ) : (
        <section className="ch-dom__card">
          <div className="ch-dom__tabs" role="tablist" aria-label="Your web address">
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
                if (start.mode !== 'ask') run('add', name)
              }}
            >
              <label htmlFor="ch-dom-name">The address you own</label>
              <div className="ch-dom__line">
                <input id="ch-dom-name" type="text" inputMode="url" autoComplete="off" placeholder="yourchurch.org" value={name} onChange={(e) => setName(e.target.value)} />
                <button type="submit" className="ch-btn" disabled={Boolean(busy) || !name.trim() || start.mode === 'ask'}>
                  {busy === 'add' ? 'Connecting…' : 'Connect it'}
                </button>
              </div>
              <p className="ch-dom__fine">It stays yours and stays where you bought it. You add two lines there, and we show you exactly what they are.</p>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                look(false)
              }}
            >
              <p>Type up to three names you would like, best first. We show which look free, then you send them to us. We register the one you want in your church’s name and connect it for you.</p>
              {wish.map((w, i) => {
                const l = looks.find((x) => x.name === w.trim().toLowerCase().replace(/^www\./, ''))
                return (
                  <div className="ch-dom__line" key={i}>
                    <input type="text" inputMode="url" autoComplete="off" aria-label={`Choice ${i + 1}`} placeholder={['yourchurch.org', 'yourchurch.church', 'yourchurchcity.com'][i]} value={w} onChange={(e) => setWish(wish.map((x, j) => (j === i ? e.target.value : x)))} />
                    {l && <span className={`ch-dom__look${l.free ? ' is-yes' : ''}`}>{l.free === true ? '✓ Looks free' : l.free === false ? 'Taken' : 'Could not check'}</span>}
                  </div>
                )
              })}
              <div className="ch-dom__act">
                <button type="submit" className="ch-btn ch-btn--line" disabled={Boolean(busy) || !wish.some((w) => w.trim())}>
                  {busy === 'look' ? 'Looking…' : 'See which are free'}
                </button>
                <button type="button" className="ch-btn" disabled={Boolean(busy) || !wish.some((w) => w.trim()) || sent !== 'no'} onClick={() => look(true)}>
                  {busy === 'send' ? 'Sending…' : sent === 'no' ? 'Send my choices to Kingdom Kit' : 'Sent'}
                </button>
              </div>
              {sent === 'yes' && <p className="ch-dom__ok">Sent. We will write back to confirm the name and any cost before anything is bought.</p>}
              {sent === 'sample' && <p className="ch-dom__ok">On a church’s own site, this sends your choices to Kingdom Kit. We confirm the name and any cost before anything is bought.</p>}
              <p className="ch-dom__fine">“Looks free” is a first look, not a promise. Nothing is bought or charged from this screen.</p>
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
}
