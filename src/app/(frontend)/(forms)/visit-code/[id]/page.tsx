import React from 'react'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import QRCode from 'qrcode'
import { getPayloadClient } from '@/lib/site'
import { getT } from '@/lib/langServer'
import { scanLink, visitSigOk } from '@/lib/visitCode'
import { FormShell } from '../../FormShell'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Your welcome desk code', robots: { index: false } }

/** The code a guest shows at the welcome desk after planning a visit. Opens only with the link they were given. */
export default async function VisitCodePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string }> }) {
  const [{ id }, { k }] = await Promise.all([params, searchParams])
  if (!/^\d{1,12}$/.test(id) || !visitSigOk(id, k)) notFound()
  const payload = await getPayloadClient()
  const doc = (await payload.findByID({ collection: 'inbox', id, depth: 0, overrideAccess: true }).catch(() => null)) as unknown as { formType?: string; name?: string | null } | null
  if (!doc || doc.formType !== 'visit') notFound()
  const t = await getT()
  const h = await headers()
  const host = h.get('x-forwarded-host') || h.get('host') || ''
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https')
  const site = (process.env.NEXT_PUBLIC_SERVER_URL || (host ? `${proto}://${host}` : '')).replace(/\/$/, '')
  const svg = await QRCode.toString(scanLink(site, payload.config.routes.admin, id), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#FFFFFF' } })
  const first = String(doc.name || '').trim().split(/\s+/)[0]
  return (
    <FormShell
      decor="arc"
      kicker={t('Plan your visit')}
      title={<>{first ? t('See you soon, {name}').replace('{name}', first) : t('See you soon')}</>}
      lede={t('Show this code at the welcome desk when you arrive, so we know you are here.')}
      aside={
        <div className="info dark">
          <h3>{t('Good to know')}</h3>
          <p>{t('Keep this page open, or take a screenshot. If you cannot find it on the day, just tell us your name.')}</p>
        </div>
      }
    >
      <div className="info vc">
        <div className="vc-code" role="img" aria-label={t('Your welcome desk code')} dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="vc-name">{String(doc.name || '')}</p>
      </div>
    </FormShell>
  )
}
