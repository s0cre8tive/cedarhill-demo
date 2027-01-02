'use client'

import React, { useEffect, useState } from 'react'
import { useField, useFormFields } from '@payloadcms/ui'
import { Writer } from '../Writer'

/** Asked once per page load: is the writing helper on for this site and this person? */
let ready: Promise<boolean> | null = null
const helperOn = () =>
  (ready ??= fetch('/api/ai-writer', { credentials: 'include' })
    .then((r) => (r.ok ? r.json() : { on: false }))
    .then((j) => Boolean(j?.on))
    .catch(() => false))

/**
 * "Help me write" under a text box in the dashboard (Embark). It reads and fills the box it sits under.
 * Shows nothing on plans without the helper, or before the helper's key is set.
 */
export function AiField({ kind = 'text', field }: { kind?: string; field?: string }) {
  const { value, setValue } = useField<string>(field ? { path: field } : {})
  // Who or what the text is about: the record's own name or title, when it has one.
  const about = useFormFields(([fields]) => String(fields?.name?.value ?? fields?.title?.value ?? fields?.question?.value ?? ''))
  // A Spanish wording line: the English it stands for, so the helper keeps its meaning.
  const source = useFormFields(([fields]) => (kind === 'spanish' ? String(fields?.source?.value ?? '') : ''))
  const [on, setOn] = useState(false)
  useEffect(() => {
    let live = true
    helperOn().then((v) => live && setOn(v))
    return () => {
      live = false
    }
  }, [])
  if (!on) return null
  return (
    <div style={{ display: 'grid', marginTop: 22 }}>
      <Writer kind={kind} about={kind === 'spanish' ? '' : about} source={source} getText={() => (typeof value === 'string' ? value : '')} onUse={(t) => setValue(t)} />
    </div>
  )
}
