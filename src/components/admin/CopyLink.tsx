'use client'

import React, { useState } from 'react'

/** A button that copies a link (the calendar or the sermon feed) so staff can paste it where it is needed. */
export function CopyLink({ link, label }: { link: string; label: string }) {
  const [said, setSaid] = useState('')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setSaid('Copied. Paste it where you need it.')
    } catch {
      // Some browsers refuse to copy by script: the link above the button can be selected and copied by hand.
      setSaid('Could not copy by itself. Select the link above and copy it.')
    }
    window.setTimeout(() => setSaid(''), 4000)
  }
  return (
    <>
      <button type="button" className="ch-btn ch-btn--line" onClick={copy}>
        {label}
      </button>
      <span className="ch-conn__said" role="status" aria-live="polite">
        {said}
      </span>
    </>
  )
}
