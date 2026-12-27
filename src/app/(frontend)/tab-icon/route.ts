import { currentChurch } from '@/churches/current'

/**
 * The icon in the browser tab for the back office: the church's own small icon once it has uploaded
 * one (setup, or Brand & Church Details), and Kingdom Kit's until then.
 */
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const c = await currentChurch()
  return new Response(null, {
    status: 307,
    headers: { location: new URL(c.favicon || '/kingdom-kit/favicon.png', req.url).toString(), 'cache-control': 'private, max-age=300' },
  })
}
