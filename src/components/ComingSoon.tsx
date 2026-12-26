import React from 'react'
import type { Church } from '@/churches/churches'

/** What visitors see while a church's site is still a private draft. No sample content, nothing to click. */
export function ComingSoon({ church, admin }: { church: Church; admin: string }) {
  const main = church.site?.main ?? church.colors.main
  const logo = church.logo && 'onLight' in church.logo ? church.logo.onLight : undefined
  return (
    <main className="kk-soon" style={{ ['--kk-soon' as string]: main }}>
      <style>{`.kk-soon{min-height:100vh;display:grid;place-items:center;padding:32px;background:#fff;color:#1c1633;text-align:center;font-family:Figtree Variable,system-ui,sans-serif}
.kk-soon div{max-width:520px}.kk-soon img{max-width:220px;max-height:120px;margin:0 auto 28px;display:block}
.kk-soon i{display:block;width:56px;height:6px;border-radius:6px;background:var(--kk-soon);margin:0 auto 28px}
.kk-soon h1{font-size:clamp(30px,6vw,46px);line-height:1.1;margin:0 0 14px;font-weight:800}
.kk-soon p{font-size:18px;line-height:1.55;margin:0;color:#4a4560}.kk-soon a{display:inline-block;margin-top:36px;font-size:14px;color:#6b6780}`}</style>
      <div>
        {logo ? <img src={logo} alt={church.name} /> : <i aria-hidden="true" />}
        <h1>{church.name}</h1>
        <p>Our new website is almost ready. Please check back soon.</p>
        <a href={admin}>Staff sign in</a>
      </div>
    </main>
  )
}

/** Shown to signed-in staff on every page of a draft site. */
export function DraftBar({ admin }: { admin: string }) {
  return (
    <div className="kk-draftbar" role="status">
      <style>{`.kk-draftbar{position:sticky;top:0;z-index:2147483000;display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;padding:9px 16px;background:#1c1633;color:#fff;font:600 14px/1.3 Figtree Variable,system-ui,sans-serif;text-align:center}
.kk-draftbar a{color:#1c1633;background:#ffd27a;border-radius:99px;padding:5px 14px;text-decoration:none;font-weight:800;white-space:nowrap}`}</style>
      <span>Private draft. Only your signed-in team can see this site.</span>
      <a href={`${admin}#publish`}>Review and publish</a>
    </div>
  )
}
