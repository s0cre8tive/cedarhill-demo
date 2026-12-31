'use client'
/**
 * Puts a photo or video in the library from a screen of ours and gives back its id.
 *
 * Online, big files cannot pass through the site itself, so the file goes straight from the browser to storage
 * (the same way the built-in upload screen does it) and the library is then told about it. Where storage is not
 * set up (a local copy), the file is sent the plain way.
 */
export async function uploadMedia(file: File, alt: string, spot = 'library'): Promise<string | number> {
  const meta = JSON.stringify({ alt, spot })
  const save = async (fileField: Blob | string) => {
    const body = new FormData()
    body.append('file', fileField as Blob)
    body.append('_payload', meta)
    const res = await fetch('/api/media', { method: 'POST', credentials: 'include', body })
    const j = await res.json().catch(() => null)
    if (!res.ok || !j?.doc?.id) throw new Error('That file could not be uploaded.')
    return j.doc.id as string | number
  }
  const route = '/api/vercel-blob-client-upload-route'
  let issued: { clientUploadContext?: { prefix?: string; signedReceipt?: string }; filename?: string; pathname?: string } | null = null
  try {
    const r = await fetch(`${route}?issue-client-upload=1`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ collectionSlug: 'media', filename: file.name, mimeType: file.type }) })
    if (r.ok) issued = await r.json()
  } catch {
    issued = null
  }
  if (!issued?.pathname || !issued.clientUploadContext?.signedReceipt) return save(file)
  const { upload } = await import('@vercel/blob/client')
  await upload(issued.pathname, file, {
    access: 'public',
    clientPayload: JSON.stringify({ collectionSlug: 'media', mimeType: file.type, signedReceipt: issued.clientUploadContext.signedReceipt }),
    contentType: file.type,
    handleUploadUrl: route,
  })
  return save(JSON.stringify({ clientUploadContext: { prefix: issued.clientUploadContext.prefix, signedReceipt: issued.clientUploadContext.signedReceipt }, collectionSlug: 'media', filename: issued.filename || file.name, mimeType: file.type, size: file.size }))
}
