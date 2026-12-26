import { getPayloadClient, photo, type Photo } from '@/lib/site'
import { localize } from '@/lib/lang'
import { getLang } from '@/lib/langServer'
import { STOCK, stockUrl, type StockKey } from '@/lib/starter'

/** Content for the Growth and Social sections: questions, stories, articles, clips, social and neighborhoods. */
const stock = (key: StockKey, w = 1200): Photo => ({ url: stockUrl(key, w), alt: STOCK[key].alt })
const pick = (keys: StockKey[], i: number) => stock(keys[i % keys.length])
const ytThumb = (url: string): Photo | null => {
  const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/)
  return m ? { url: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`, alt: '' } : null
}

export async function getLookExtras() {
  return localize(await lookExtrasRaw(), await getLang())
}
async function lookExtrasRaw() {
  const payload = await getPayloadClient()
  const [faqs, stories, articles, clips, sermons, x] = await Promise.all([
    payload.find({ collection: 'faqs', sort: 'order', limit: 12, depth: 0 }),
    payload.find({ collection: 'stories', sort: 'order', limit: 3, depth: 0 }),
    payload.find({ collection: 'articles', sort: '-date', limit: 3, depth: 1 }),
    payload.find({ collection: 'clips', sort: '-date', limit: 8, depth: 1 }),
    payload.find({ collection: 'sermons', sort: '-date', limit: 12, depth: 0 }),
    payload.findGlobal({ slug: 'site-extras', depth: 1 }),
  ])
  const minutes = (body?: string | null) => Math.max(2, Math.round((body ?? '').split(/\s+/).length / 200))
  return {
    faqs: faqs.docs.map((f) => ({ id: String(f.id), question: f.question, answer: f.answer })),
    stories: stories.docs.map((s) => ({ id: String(s.id), quote: s.quote, name: s.name, detail: s.detail ?? '' })),
    articles: articles.docs.map((a, i) => ({
      id: String(a.id),
      title: a.title,
      summary: a.summary,
      author: a.author ?? '',
      minutes: minutes(a.body),
      image: photo(a.image, 'card') ?? pick(['bible', 'prayer', 'kids'], i),
    })),
    clips: clips.docs.map((c, i) => ({
      id: String(c.id),
      title: c.title,
      detail: c.detail ?? '',
      length: c.length ?? '',
      video: c.video,
      date: c.date,
      image: photo(c.image, 'card') ?? ytThumb(c.video) ?? pick(['band', 'hero', 'congregation', 'prayer', 'youth'], i),
    })),
    library: sermons.docs.map((s) => ({
      id: String(s.id),
      title: s.title,
      date: s.date,
      preacher: (s as { preacher?: string | null }).preacher ?? '',
      scripture: (s as { scripture?: string | null }).scripture ?? '',
      video: (s as { video?: string | null }).video ?? '',
    })),
    handle: x.handle ?? '',
    socials: (
      [
        ['Instagram', x.instagram],
        ['TikTok', x.tiktok],
        ['YouTube', x.youtube],
        ['Facebook', x.facebook],
      ] as Array<[string, string | null | undefined]>
    ).filter((s): s is [string, string] => Boolean(s[1])),
    posts: (x.posts ?? []).map((p, i) => ({
      label: p.label,
      caption: p.caption ?? '',
      link: p.link ?? '',
      image: photo(p.image, 'card') ?? pick(['hero', 'kids', 'outreach', 'bible'], i),
    })),
    verse: x.verse ? { text: x.verse, ref: x.verseRef ?? '', version: x.verseVersion ?? '', hashtag: x.hashtag ?? '' } : null,
    areas: (x.areas ?? []).map((a) => a.name),
    areaPhoto: stock('door'),
  }
}
export type LookExtras = Awaited<ReturnType<typeof getLookExtras>>

export async function getArticle(id: string) {
  return localize(await articleRaw(id), await getLang())
}
async function articleRaw(id: string) {
  const payload = await getPayloadClient()
  try {
    const a = await payload.findByID({ collection: 'articles', id, depth: 1 })
    return { title: a.title, summary: a.summary, body: a.body ?? '', author: a.author ?? '', date: a.date, image: photo(a.image, 'large') }
  } catch {
    return null
  }
}
