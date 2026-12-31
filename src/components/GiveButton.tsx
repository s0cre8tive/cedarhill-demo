'use client'
import React from 'react'
import Script from 'next/script'
import type { GiveWay } from '@/lib/giving'

/**
 * The button on a church's own Give page. Tithe.ly and Planning Center Giving open their secure form over the
 * page; if their script does not load, the same button simply opens the provider's page. Any other provider
 * opens in a new tab.
 */
export function GiveButton({ way, label }: { way: GiveWay; label: string }) {
  if (way.kind === 'tithely')
    return (
      <>
        <Script
          src="https://tithe.ly/widget/v3/give.js?3"
          strategy="afterInteractive"
          onLoad={() => {
            const w = window as unknown as { tw?: { create_tithely_widget?: () => void } }
            w.tw?.create_tithely_widget?.()
          }}
        />
        <a className="btn btn--violet tithely-give-btn" data-church-id={way.churchId} href={way.link} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      </>
    )
  if (way.kind === 'churchcenter')
    return (
      <>
        <Script src="https://js.churchcenter.com/modal/v1" strategy="afterInteractive" />
        <a className="btn btn--violet" href={way.link} data-open-in-church-center-modal="true">
          {label}
        </a>
      </>
    )
  return (
    <a className="btn btn--violet" href={way.link} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  )
}
