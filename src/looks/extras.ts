import { getPayloadClient, inLanguage, ownDesignColors, photo, type Photo } from '@/lib/site'
import { textTile, tileColors } from '@/lib/textTile'
import { SAMPLE, STOCK, stockUrl, type StockKey } from '@/lib/starter'
import { SAMPLE_EXTRAS, STARTER_EXTRAS } from '@/lib/starterExtras'
import { ownOnly } from '@/collections/sample'
import { currentChurch } from '@/churches/current'

/** Content for the Growth and Social sections: questions, stories, articles, clips, social and neighborhoods. */
const stock = (key: StockKey, w = 1200): Photo => ({ url: stockUrl(key, w), alt: STOCK[key].alt })
const pick = (keys: StockKey[], i: number) => stock(keys[i % keys.length])
const ytThumb = (url: string): Photo | null => {
  const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/)
  return m ? { url: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`, alt: '' } : null
}

export async function getLookExtras() {
  return inLanguage(await lookExtrasRaw())
}
async function lookExtrasRaw() {
  const payload = await getPayloadClient()
  // A church's own site leaves out the sample questions, stories, articles, clips and social posts.
  const mine = Boolean((await currentChurch()).fromSetup)
  const own = (field: string, names: readonly string[]) => ({ and: mine ? [ownOnly(field, names)] : [] })
  const [faqs, stories, articles, clips, sermons, x0] = await Promise.all([
    payload.find({ collection: 'faqs', where: own('question', SAMPLE_EXTRAS.faqs), sort: 'order', limit: 12, depth: 0 }),
    payload.find({ collection: 'stories', where: own('name', SAMPLE_EXTRAS.stories), sort: 'order', limit: 3, depth: 0 }),
    payload.find({ collection: 'articles', where: own('title', SAMPLE_EXTRAS.articles), sort: '-date', limit: 3, depth: 1 }),
    payload.find({ collection: 'clips', where: own('title', SAMPLE_EXTRAS.clips), sort: '-date', limit: 8, depth: 1 }),
    payload.find({ collection: 'sermons', where: own('title', SAMPLE.sermons), sort: '-date', limit: 12, depth: 0 }),
    payload.findGlobal({ slug: 'site-extras', depth: 1 }),
  ])
  // The social links, posts, verse and neighborhoods are one record: each part still equal to the starter's is a sample.
  const S = STARTER_EXTRAS
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  const x = !mine
    ? x0
    : {
        ...x0,
        handle: x0.handle === S.handle ? '' : x0.handle,
        instagram: x0.instagram === S.instagram ? '' : x0.instagram,
        facebook: x0.facebook === S.facebook ? '' : x0.facebook,
        youtube: x0.youtube === S.youtube ? '' : x0.youtube,
        tiktok: x0.tiktok === S.tiktok ? '' : x0.tiktok,
        posts: same((x0.posts ?? []).map((p) => p.label), S.posts.map((p) => p.label)) ? [] : x0.posts,
        verse: x0.verse === S.verse ? '' : x0.verse,
        areas: same((x0.areas ?? []).map((a) => a.name), S.areas.map((a) => a.name)) ? [] : x0.areas,
      }
  // A church's own site: no stock photo stands in for its own article or clip (see lib/textTile.ts).
  const church = await currentChurch()
  const tiles = mine ? tileColors(church.site, ownDesignColors(church.slug)) : null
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
      image: photo(a.image, 'card') ?? (tiles ? textTile(a.title, tiles, i) : pick(['bible', 'prayer', 'kids'], i)),
    })),
    clips: clips.docs.map((c, i) => ({
      id: String(c.id),
      title: c.title,
      detail: c.detail ?? '',
      length: c.length ?? '',
      video: c.video,
      date: c.date,
      image: photo(c.image, 'card') ?? ytThumb(c.video) ?? (tiles ? textTile(c.title, tiles, i) : pick(['band', 'hero', 'congregation', 'prayer', 'youth'], i)),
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
    reviewLink: (x as { reviewLink?: string | null }).reviewLink ?? '',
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
      image: photo(p.image, 'card') ?? (tiles ? textTile(p.label, tiles, i) : pick(['hero', 'kids', 'outreach', 'bible'], i)),
    })),
    verse: x.verse ? { text: x.verse, ref: x.verseRef ?? '', version: x.verseVersion ?? '', hashtag: x.hashtag ?? '' } : null,
    areas: (x.areas ?? []).map((a) => a.name),
    areaPhoto: stock('door'),
  }
}
export type LookExtras = Awaited<ReturnType<typeof getLookExtras>>

export async function getArticle(id: string) {
  return inLanguage(await articleRaw(id))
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
