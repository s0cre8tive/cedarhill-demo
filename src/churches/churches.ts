/**
 * Church identity: the answers a church gives at setup (name, logo, colors, address, phone,
 * service times, headline, pastors). Every page, form, email and the dashboard read the church
 * from here through currentChurch() (src/churches/current.ts) instead of having a name written in.
 *
 * The twelve sample churches below are twelve saved sets of those answers, one per ready-made
 * design. The live demo shows the church that belongs to the design in view. A real church's
 * site (KIT_PACKAGE set) is always a single church.
 *
 * No server-only imports here, so client components and the request proxy can read it.
 */
export type ChurchSlug =
  | 'cedar' | 'lantern' | 'meadow' | 'hearth'
  | 'summit' | 'riverbend' | 'daybreak' | 'renew'
  | 'overflow' | 'bloom' | 'anthem' | 'mosaic'

export type ChurchService = { name: string; day?: string; time: string; note?: string }
/** A photo that ships with the site (in /public). `at` is the CSS object-position that keeps faces in frame. */
export type ChurchPhoto = { src: string; alt: string; at?: string }
export type ChurchPastor = { name: string; title: string; bio: string; photo?: ChurchPhoto }
/** One location of a church that meets in several. `pastor` is the position of its pastor in the church's pastors list. */
export type ChurchCampus = { slug: string; name: string; region: string; street: string; times: string; blurb: string; pastor?: number; photo?: ChurchPhoto }
/** One "what this church is about" row: a short title, a sentence, and a photo. */
export type ChurchReason = { title: string; text: string; photo?: ChurchPhoto }

/**
 * A page of its own for one big thing the church is promoting: a special night, a fast, a campaign.
 * It is promoted in the announcement bar or in the header's featured card, and can carry a sign-up.
 * Until events in the back office can hold this much (stage 2), a sample church's are saved here.
 */
export type ChurchSpotlight = {
  /** Last part of the page's address: /look/daybreak/night-of-worship */
  slug: string
  /** Where it is promoted on the home page. */
  place: 'bar' | 'featured'
  /** The short line shown in the bar or the card. */
  promo: string
  label: string
  title: string
  when: string
  where?: string
  intro: string
  photo?: ChurchPhoto
  blocks: Array<{ id: string; title: string; intro?: string; items: Array<{ title: string; tag?: string; text: string; link?: { label: string; spot: string } }>; note?: string }>
  /** Lands in the inbox as a sign-up, tagged with `what`. */
  signUp?: { title: string; text: string; points?: string[]; what: string; button: string; done: string }
}

export type ChurchLogo = {
  /** Small square icon, cut out: dashboard corner, and beside the name when there is no full logo. */
  mark: string
  /** Full logo (it includes the church's name), cut out with no background, for light backgrounds. */
  onLight?: string
  /** The same logo recolored for dark backgrounds: dark footers, dark menu bars, over photos. */
  onDark?: string
  /** The same logo in plain white, for designs that set it over photos and black. */
  white?: string
  /** Stacked (tall) logos get more height than wide ones. */
  tall?: boolean
}

export type ChurchColors = {
  /** Buttons and links in the dashboard. Dark enough for white text on it and for text on white. */
  main: string
  /** Hover / pressed shade of main. */
  mainDeep: string
  /** Darkest brand color: headings and dark panels. */
  ink: string
  /** Second color for small labels. Readable on white. */
  accent: string
}

export type Church = {
  slug: ChurchSlug
  /** The design this church is shown in right now, when staff picked one other than the saved set it started from. Its own colors and fonts are fitted to this design. */
  design?: string
  /** Full name: "Lantern Street Chapel" */
  name: string
  /** How people say it: "Lantern Street" */
  short: string
  /** Two letters for small badges. */
  initials: string
  town: string
  street: string
  /** City line as shown under the street. Sample churches use the town alone. */
  cityLine: string
  phone: string
  email: string
  /** Social handle shown on the link page. */
  handle: string
  services: ChurchService[]
  /** Homepage headline, one entry per line. */
  headline: string[]
  /** One or two sentences under the headline. */
  lede: string
  /** The About section: a short title and one or two paragraphs. */
  about: { title: string; paragraphs: string[] }
  pastors: ChurchPastor[]
  /** Up to three short reasons people choose this church. Designs that have a "why us" section show them. */
  reasons?: ChurchReason[]
  /** The church's own photos for the header and the About section, until staff upload theirs. */
  photos?: { heroes: ChurchPhoto[]; about?: ChurchPhoto; aboutInset?: ChurchPhoto; sermon?: ChurchPhoto; /** The building, for "Find us". */ exterior?: ChurchPhoto; /** Stand-in pictures for sermons with no video thumbnail. */ library?: ChurchPhoto[]; /** Three photos for designs that show a set of three. */ trio?: ChurchPhoto[]; /** Photos for a moving photo row. */ row?: ChurchPhoto[]; /** Stand-in pictures for event cards with no flyer. */ events?: ChurchPhoto[]; /** Short silent video clips for a video header, played in turn. Empty or missing: the header shows the hero photos. */ clips?: string[]; /** A still of the first clip, shown while it loads and to visitors who ask for reduced motion. */ poster?: string; /** Stand-in pictures for the social feed's posts (Bloom). */ social?: ChurchPhoto[]; /** Stand-in covers for the short sermon clips (Bloom). */ covers?: ChurchPhoto[] }
  /** A short line above the headline, for designs that have one. */
  kicker?: string
  /** Pages for the things the church is promoting right now (see ChurchSpotlight). */
  spotlights?: ChurchSpotlight[]
  /** More than one location (Renew). Each gets a page of its own. Until the back office has campuses (stage 2), a sample church's are saved here. */
  campuses?: ChurchCampus[]
  /** When the church meets online, as one line: "Sundays online at 9:00 & 11:30 AM ET". */
  online?: string
  /** Two things the church is promoting right now, shown as large tiles (Renew). */
  promos?: Array<{ small?: string; top: string; big: string; foot: string; /** Which page the card opens. Events unless set. */ go?: 'visit' | 'events' }>
  /** Outreach or program tiles (Renew): a short title, one line, and a photo or a flat color. */
  tiles?: Array<{ title: string; sub: string; photo?: ChurchPhoto; tone?: 'gray' | 'warm' | 'teal' | 'blue' }>
  /** Up to three big numbers for designs with a numbers strip. */
  stats?: Array<{ n: number; label: string }>
  logo: ChurchLogo
  colors: ChurchColors
  /** The church's own browser tab icon, when it has uploaded one. Until then the tab shows Kingdom Kit's. */
  favicon?: string
  /** True when this church was built from the setup answers in the back office (Brand & Church Details). */
  fromSetup?: boolean
  /** The church's own statement of beliefs, written in setup or in Brand & Church Details. Sample churches show the sample statement. */
  beliefs?: { intro: string; items: Array<{ title: string; text: string; refs: string[] }> }
  /** A set-up church's site stays a private draft until staff publish it. */
  published?: boolean
  /** The church's own colors for the website, when it chose any at setup. Empty = the design's own colors. */
  site?: {
    main: string | null
    accent: string | null
    /** Page background, text, and the dark sections. Empty = the design's own. */
    bg?: string | null
    ink?: string | null
    dark?: string | null
    /** Font keys from churches/fonts.ts; empty = the design's own. */
    head?: string | null
    body?: string | null
  }
  /** The dashboard's own name, colors and fonts, where the church set any. Otherwise it follows the website. */
  dash?: { name?: string | null; head?: string | null; body?: string | null }
  /** An online-only church: no street address; the place to go is its web address. */
  onlineOnly?: boolean
  /** The church's tradition (churches/traditions.ts). Sample churches have none and read as designed. */
  tradition?: string
  /** False when the church switched off the scrolling band of words some designs have. Anything else: on. */
  band?: boolean
}

const midweek = { name: 'Groups and Prayer', day: 'Wednesday', time: '7:00 PM' }

export const CHURCHES: Record<ChurchSlug, Church> = {
  // ---------- Care ----------
  cedar: {
    slug: 'cedar',
    name: 'Cedar Hill Church',
    short: 'Cedar Hill',
    initials: 'CH',
    town: 'Maple Grove',
    street: '2140 Cedar Hill Road',
    cityLine: 'Maple Grove, MD 20999',
    phone: '(301) 555-0142',
    email: 'hello@cedarhill.example',
    handle: '@cedarhillchurch',
    services: [
      { name: 'Sunday Worship', day: 'Sunday', time: '10:30 AM', note: 'Kids check-in opens at 10:10' },
      { name: 'Wednesday Night Groups', day: 'Wednesday', time: '7:00 PM', note: 'Dinner at 6:15 · all ages' },
      { name: 'Neighbors Pantry', day: 'Saturday', time: '9–11 AM', note: 'Free groceries · no sign-up needed' },
    ],
    headline: ['Deep roots.', 'Open doors.'],
    lede: 'A church family in Maple Grove for people who are curious, tired, hopeful or all three.',
    about: { title: 'A church you can grow up in.', paragraphs: ['Cedars grow slowly and live for centuries. We think faith works the same way: rooted in Scripture, held together by people who show up for each other, and strong enough to give shade to the whole neighborhood. Last spring we baptized nineteen people in one morning, and their stories are why we do this.', 'Sundays are a little loud, the coffee is good, and the kids’ rooms are checked in and safe. You don’t need to know anything to belong here.'] },
    pastors: [
      { name: 'Pastors Jacob & Renee Walker', title: 'Lead Pastors', bio: 'Jacob and Renee have led Cedar Hill together for twelve years. They love a full fellowship hall, a long walk after Sunday dinner, and a sermon that sends people out ready to serve their neighbors.' },
    ],
    logo: { mark: '/cedarhill-logo.png' },
    colors: { main: '#5B3FD9', mainDeep: '#4A2FC4', ink: '#1C1633', accent: '#C2410C' },
  },
  lantern: {
    slug: 'lantern',
    name: 'Lantern Street Chapel',
    short: 'Lantern Street',
    initials: 'LS',
    town: 'Harbor Glen',
    street: '18 Lantern Street',
    cityLine: 'Harbor Glen',
    phone: '(410) 555-0117',
    email: 'hello@lanternstreetchapel.example',
    handle: '@lanternstreetchapel',
    services: [{ name: 'Sunday Worship', day: 'Sunday', time: '9:00 & 11:00 AM' }, midweek, { name: 'Harbor Table', day: 'Saturday', time: '9–11 AM' }],
    headline: ['A light on', 'in the window.'],
    lede: 'Lantern Street Chapel has gathered on this corner since 1921. Hymns, Scripture, the Lord’s Table, and a pew with room for you.',
    about: { title: 'Old hymns, open arms.', paragraphs: ['We are a small congregation with a long memory. Our worship follows the church calendar, our choir still rehearses on Thursdays, and communion is served every Sunday.', 'Whether you grew up in church or have never set foot in one, you are welcome to sit, listen and stay for coffee in the parish hall.'] },
    pastors: [
      { name: 'Rev. Thomas Avery', title: 'Senior Pastor', bio: 'Pastor Tom has served Lantern Street for nine years. He preaches most Sundays and tends the chapel’s vegetable garden.', photo: { src: '/churches/lantern/face-avery.jpg', alt: 'Rev. Thomas Avery' } },
      { name: 'Rev. Grace Lindqvist', title: 'Associate Pastor', bio: 'Grace leads pastoral care and the Wednesday evening prayer service.', photo: { src: '/churches/lantern/face-lindqvist.jpg', alt: 'Rev. Grace Lindqvist', at: 'center 30%' } },
      { name: 'Naomi Carter', title: 'Director of Music', bio: 'Naomi directs the choir and plays the 1938 pipe organ every Sunday at 11:00.', photo: { src: '/churches/lantern/face-carter.jpg', alt: 'Naomi Carter' } },
    ],
    reasons: [
      { title: 'Hymns & Scripture', text: 'Our worship follows the church calendar, and our choir still rehearses on Thursdays.', photo: { src: '/churches/lantern/bible.jpg', alt: 'An open Bible on a wooden table' } },
      { title: 'The Lord’s Table', text: 'Communion is served every Sunday at both services.', photo: { src: '/churches/lantern/communion.jpg', alt: 'A chalice, a loaf of bread and two candles on the communion table' } },
      { title: 'Room for You', text: 'Sit, listen and stay for coffee in the parish hall, whether you grew up in church or never set foot in one.', photo: { src: '/churches/lantern/coffee.jpg', alt: 'Neighbors talking over coffee after the service' } },
    ],
    photos: {
      heroes: [
        { src: '/churches/lantern/door.jpg', alt: 'A greeter shaking hands with a visitor at the chapel door', at: '35% center' },
        { src: '/churches/lantern/fellowship.jpg', alt: 'Church members laughing together outside the chapel after the service' },
        { src: '/churches/lantern/congregation.jpg', alt: 'Families singing from hymnals in the chapel pews', at: '38% center' },
      ],
      about: { src: '/churches/lantern/congregation.jpg', alt: 'Families singing from hymnals in the chapel pews' },
    },
    logo: { mark: '/logos/lantern-mark.png', onLight: '/logos/lantern-on-light.png', onDark: '/logos/lantern-on-dark.png', tall: true },
    colors: { main: '#14213D', mainDeep: '#0C152B', ink: '#14213D', accent: '#8F5D00' },
  },
  meadow: {
    slug: 'meadow',
    name: 'New Meadow Community Church',
    short: 'New Meadow',
    initials: 'NM',
    town: 'Fairbrook',
    street: '600 Meadow Lane',
    cityLine: 'Fairbrook',
    phone: '(240) 555-0166',
    email: 'hello@newmeadowchurch.example',
    handle: '@newmeadowchurch',
    services: [{ name: 'Sunday Worship', day: 'Sunday', time: '10:00 AM' }, midweek, { name: 'Fairbrook Serve Days', day: 'Saturday', time: '9–11 AM' }],
    headline: ['Come grow', 'with us.'],
    lede: 'New Meadow is a young church full of strollers, grandparents and first-timers. Wear what you’re wearing. Bring the kids.',
    about: { title: 'Room to breathe. Room to grow.', paragraphs: ['We started in a living room in 2019 and now fill a school gym every Sunday. We keep things simple: sing, open the Bible, pray for each other and eat together often. This year we baptized eleven neighbors in the creek behind the school, and their stories are why we do this.', 'Kids are loved here, noise is fine, and nobody will ask you to stand up and introduce yourself.'] },
    pastors: [
      { name: 'Pastor Jordan Ellis', title: 'Lead Pastor', bio: 'Jordan and his wife, Amara, planted New Meadow with eleven friends. He coaches rec soccer on Saturdays.', photo: { src: '/churches/meadow/face-jordan.jpg', alt: 'Pastor Jordan Ellis', at: '50% 30%' } },
      { name: 'Amara Ellis', title: 'Family Ministries', bio: 'Amara leads Meadow Kids and makes sure every volunteer is trained and background-checked.', photo: { src: '/churches/meadow/face-amara.jpg', alt: 'Amara Ellis', at: '50% 30%' } },
      { name: 'Sam Whitlock', title: 'Groups & Outreach', bio: 'Sam connects people to small groups and organizes Fairbrook Serve Days.', photo: { src: '/churches/meadow/face-sam.jpg', alt: 'Sam Whitlock', at: '50% 25%' } },
    ],
    reasons: [
      { title: 'Wear what you’re wearing', text: 'Jeans, work clothes, Sunday best. Nobody is checking.' },
      { title: 'Bring the kids', text: 'Kids are loved here, and noise is fine.' },
      { title: 'No spotlight', text: 'Nobody will ask you to stand up and introduce yourself.' },
    ],
    photos: {
      heroes: [
        { src: '/churches/meadow/worship.jpg', alt: 'The worship band leading songs in the school gym', at: '70% 25%' },
        { src: '/churches/meadow/kids.jpg', alt: 'Children laughing over a craft with their leader', at: '35% 30%' },
        { src: '/churches/meadow/families.jpg', alt: 'Two young families talking outside the school after the service', at: '50% 20%' },
        { src: '/churches/meadow/serve.jpg', alt: 'Volunteers planting flowers at a neighborhood park', at: '60% 55%' },
        { src: '/churches/meadow/group.jpg', alt: 'A small group talking with open Bibles and coffee in a living room', at: '50% 20%' },
        { src: '/churches/meadow/kidstory.jpg', alt: 'A leader reading a picture book to a circle of children', at: '45% 40%' },
        { src: '/churches/meadow/coffee.jpg', alt: 'Friends laughing over coffee outside after the service', at: '40% 30%' },
        { src: '/churches/meadow/youth.jpg', alt: 'Teenagers laughing on a couch while one plays guitar', at: '42% 40%' },
      ],
      about: { src: '/churches/meadow/group.jpg', alt: 'A small group talking with open Bibles and coffee in a living room', at: '50% 20%' },
      aboutInset: { src: '/churches/meadow/coffee.jpg', alt: 'Friends laughing over coffee outside after the service', at: '40% 30%' },
      sermon: { src: '/churches/meadow/preaching.jpg', alt: 'A pastor preaching with an open Bible' },
    },
    logo: { mark: '/logos/meadow-mark.png', onLight: '/logos/meadow-on-light.png', onDark: '/logos/meadow-on-dark.png', tall: true },
    colors: { main: '#2F6B3F', mainDeep: '#24552F', ink: '#1F3324', accent: '#A84B08' },
  },
  hearth: {
    slug: 'hearth',
    name: 'Hearthside Church',
    short: 'Hearthside',
    initials: 'HC',
    town: 'Willow Bend',
    street: '75 Orchard Road',
    cityLine: 'Willow Bend',
    phone: '(443) 555-0128',
    email: 'hello@hearthsidechurch.example',
    handle: '@hearthsidechurch',
    services: [{ name: 'Worship and Hearth Kids', day: 'Sunday', time: '10:00 AM', note: 'Most of us stay for lunch' }, { name: 'Supper, Groups and Prayer', day: 'Wednesday', time: '7:00 PM', note: 'Supper is on us' }, { name: 'Saturday Table', day: 'Saturday', time: '9–11 AM', note: 'Come to receive or to serve' }],
    headline: ['Pull up a chair.', 'You’re family here.'],
    lede: 'Hearthside is a church that feels like a kitchen table: Scripture opened, prayers said out loud, and always one more seat.',
    about: { title: 'A warm place to land.', paragraphs: ['We are about two hundred people who know each other’s names. Sundays are simple: we sing, we open the Bible, we pray for whoever needs it, and most of us stay for lunch. Around these tables, people tell their stories, and last Easter we baptized eight of them.', 'If church is new to you, or it has been a while, come as you are. Nobody is put on the spot, and the coffee is already on.'] },
    pastors: [
      { name: 'Pastor Ben Calloway', title: 'Lead Pastor', bio: 'Ben has pastored Hearthside for eight years. He preaches most Sundays and smokes the brisket for the fall picnic.', photo: { src: '/churches/hearth/face-ben.jpg', alt: 'Pastor Ben Calloway smiling in the sanctuary', at: '50% 20%' } },
      { name: 'Pastor Denise Calloway', title: 'Care & Prayer', bio: 'Denise leads the prayer team and visits every new family in their first month.', photo: { src: '/churches/hearth/face-denise.jpg', alt: 'Pastor Denise Calloway smiling in the lobby', at: '50% 20%' } },
      { name: 'Daniel Kim', title: 'Kids & Youth', bio: 'Daniel runs Hearth Kids and Embers Youth, and somehow knows every child’s favorite snack.', photo: { src: '/churches/hearth/face-daniel.jpg', alt: 'Daniel Kim smiling in the youth room', at: '50% 20%' } },
    ],
    photos: {
      // The header photo. A church's own site shows the photos staff upload to "Homepage header".
      heroes: [{ src: '/churches/hearth/congregation.jpg', alt: 'The congregation standing and singing', at: '35% 30%' }, { src: '/churches/hearth/front-door.jpg', alt: 'A greeter welcoming a family at the doors', at: '50% 30%' }],
      about: { src: '/churches/hearth/coffee.jpg', alt: 'Friends laughing over coffee after the service', at: '40% center' },
      aboutInset: { src: '/churches/hearth/prayer.jpg', alt: 'Two people praying with a young woman in the sanctuary' },
      sermon: { src: '/churches/hearth/open-bible.jpg', alt: 'An open Bible beside a cup of coffee' },
      exterior: { src: '/churches/hearth/front-door.jpg', alt: 'A greeter welcoming a family at the doors', at: '50% 30%' },
      library: [{ src: '/churches/hearth/open-bible.jpg', alt: '' }, { src: '/churches/hearth/small-group.jpg', alt: '' }, { src: '/churches/hearth/coffee.jpg', alt: '', at: '40% center' }],
      // Numbered set (same order as Bloom's): 0 door, 1 coffee, 2 worship, 3 quiet, 4 worship, 5 kids, 6 youth, 7 small group,
      // 8 worship team, 9 prayer team, 10 pantry, 11 serve team, 12 baptism, 13 open Bible, 14 extra.
      row: [
        { src: '/churches/hearth/front-door.jpg', alt: 'A greeter welcoming a family at the doors', at: '50% 30%' },
        { src: '/churches/hearth/coffee.jpg', alt: 'Friends laughing over coffee after the service', at: '40% center' },
        { src: '/churches/hearth/congregation.jpg', alt: 'The congregation standing and singing', at: '35% 30%' },
        { src: '/churches/hearth/open-bible.jpg', alt: 'An open Bible beside a cup of coffee' },
        { src: '/churches/hearth/choir.jpg', alt: 'The choir singing in blue robes' },
        { src: '/churches/hearth/kids-story.jpg', alt: 'A leader reading to a circle of children' },
        { src: '/churches/hearth/youth.jpg', alt: 'Teenagers laughing around a guitar' },
        { src: '/churches/hearth/small-group.jpg', alt: 'A small group talking with open Bibles' },
        { src: '/churches/hearth/choir.jpg', alt: 'The choir singing in blue robes' },
        { src: '/churches/hearth/prayer.jpg', alt: 'Two people praying with a young woman' },
        { src: '/churches/hearth/pantry.jpg', alt: 'Volunteers packing grocery bags' },
        { src: '/churches/hearth/pantry.jpg', alt: 'Volunteers packing grocery bags' },
        { src: '/churches/hearth/congregation.jpg', alt: 'The congregation standing and singing' },
        { src: '/churches/hearth/open-bible.jpg', alt: 'An open Bible beside a cup of coffee' },
        { src: '/churches/hearth/kids-christmas.jpg', alt: 'Children making Christmas crafts with a volunteer' },
      ],
      events: [{ src: '/churches/hearth/coffee.jpg', alt: 'Friends laughing over coffee', at: '40% center' }, { src: '/churches/hearth/pantry.jpg', alt: 'Volunteers packing grocery bags' }, { src: '/churches/hearth/kids-christmas.jpg', alt: 'Children making Christmas crafts with a volunteer' }, { src: '/churches/hearth/choir.jpg', alt: 'The choir singing in blue robes' }],
    },
    logo: { mark: '/logos/hearth-mark.png', onLight: '/logos/hearth-on-light.png', onDark: '/logos/hearth-on-dark.png', tall: true },
    colors: { main: '#A8431F', mainDeep: '#8A3518', ink: '#2B1D14', accent: '#A8431F' },
  },

  // ---------- Growth ----------
  summit: {
    slug: 'summit',
    name: 'Summit City Church',
    short: 'Summit City',
    initials: 'SC',
    town: 'Ridgemont',
    street: '400 Granite Avenue',
    cityLine: 'Ridgemont',
    phone: '(202) 555-0190',
    email: 'hello@summitcitychurch.example',
    handle: '@summitcitychurch',
    services: [{ name: 'Sunday Worship', day: 'Sunday', time: '9:00, 10:45 AM & 5:00 PM' }, midweek, { name: 'City Serve', day: 'Saturday', time: '9–11 AM' }],
    headline: ['Higher ground', 'for everyone.'],
    lede: 'One church, three Sunday services and forty small groups across Ridgemont. Find a seat, then find your people.',
    about: { title: 'Built for the climb.', paragraphs: ['Summit City exists to help people take their next step toward Jesus, whether that is a first visit or a fortieth year of faith.', 'Expect clear Bible teaching, music you can sing, and a kids’ ministry your children will ask to come back to.'] },
    pastors: [
      { name: 'Pastor Andre Whitfield', title: 'Senior Pastor', bio: 'Andre has led Summit City since 2014 and teaches most weekends.', photo: { src: '/churches/summit/face-andre.jpg', alt: 'Pastor Andre Whitfield', at: '50% 20%' } },
      { name: 'Pastor Lena Morales', title: 'Executive Pastor', bio: 'Lena leads the staff, the three-service Sunday and every volunteer team.', photo: { src: '/churches/summit/face-lena.jpg', alt: 'Pastor Lena Morales', at: '50% 20%' } },
      { name: 'Chris Tan', title: 'Groups Pastor', bio: 'Chris has launched forty small groups and wants you in one by next month.', photo: { src: '/churches/summit/face-chris.jpg', alt: 'Chris Tan', at: '50% 20%' } },
    ],
    kicker: 'Three services every Sunday',
    stats: [
      { n: 3, label: 'Sunday services' },
      { n: 40, label: 'Small groups' },
      { n: 12, label: 'Years in the city' },
    ],
    photos: {
      // Summit's header only uses large, full-room worship photos.
      heroes: [
        { src: '/churches/summit/worship.jpg', alt: 'A full room worshipping under blue stage lights' },
        { src: '/churches/summit/worship-hands.jpg', alt: 'Hands raised across the main floor and balcony during worship', at: '50% 62%' },
        { src: '/churches/summit/worship-cross.jpg', alt: 'The congregation worshipping toward a lit cross on stage', at: '60% 45%' },
      ],
      about: { src: '/churches/summit/door.jpg', alt: 'A greeter welcoming a family at the front doors', at: '60% center' },
      aboutInset: { src: '/churches/summit/coffee.jpg', alt: 'Friends laughing over coffee after the service', at: '35% center' },
      sermon: { src: '/churches/summit/preaching.jpg', alt: 'Pastor Andre Whitfield preaching on stage', at: '50% 20%' },
      exterior: { src: '/churches/summit/exterior.jpg', alt: 'Families walking into the church building on a sunny morning', at: '60% center' },
      library: [
        { src: '/churches/summit/preaching.jpg', alt: '', at: '50% 20%' },
        { src: '/churches/summit/congregation.jpg', alt: '' },
        { src: '/churches/summit/worship.jpg', alt: '' },
        { src: '/churches/summit/door.jpg', alt: '' },
        { src: '/churches/summit/bible.jpg', alt: '' },
        { src: '/churches/summit/quiet.jpg', alt: '' },
      ],
    },
    logo: { mark: '/logos/summit-mark.png', onLight: '/logos/summit-on-light.png', onDark: '/logos/summit-on-dark.png', tall: true },
    colors: { main: '#1747E5', mainDeep: '#1038BD', ink: '#0B0D12', accent: '#1747E5' },
  },
  riverbend: {
    slug: 'riverbend',
    name: 'Riverbend Fellowship',
    short: 'Riverbend',
    initials: 'RF',
    town: 'Alder Falls',
    street: '75 Mill Race Road',
    cityLine: 'Alder Falls',
    phone: '(503) 555-0128',
    email: 'hello@riverbendfellowship.example',
    handle: '@riverbendfellowship',
    services: [{ name: 'Sunday Worship', day: 'Sunday', time: '9:30 & 11:15 AM' }, midweek, { name: 'Mill Race Meals', day: 'Saturday', time: '9–11 AM' }],
    headline: ['Slow down.', 'Go deeper.'],
    lede: 'Riverbend is a teaching church. We read whole books of the Bible together, write about what we learn, and practice it in small groups by the river.',
    about: { title: 'A people shaped by the Word.', paragraphs: ['Every sermon here comes with study notes, a group guide and a short article, so Sunday keeps working on you through the week.', 'We are unhurried on purpose. Stay after the service; there is always soup on the first Sunday of the month.'] },
    pastors: [
      { name: 'Dr. Miriam Castellanos', title: 'Teaching Pastor', bio: 'Miriam taught New Testament for a decade before coming to Riverbend. She preaches three Sundays a month.', photo: { src: '/churches/riverbend/face-miriam.jpg', alt: 'Dr. Miriam Castellanos', at: '50% 25%' } },
      { name: 'Pastor Eli Brandt', title: 'Pastor of Formation', bio: 'Eli writes the weekly group guides and leads the fall retreat.', photo: { src: '/churches/riverbend/face-eli.jpg', alt: 'Pastor Eli Brandt', at: '50% 25%' } },
      { name: 'Joy Achebe', title: 'Community Life', bio: 'Joy runs Mill Race Meals and the first-Sunday soup lunch.', photo: { src: '/churches/riverbend/face-joy.jpg', alt: 'Joy Achebe', at: '50% 25%' } },
    ],
    photos: {
      heroes: [
        { src: '/churches/riverbend/rb-after.jpg', alt: 'Friends laughing over coffee outside after the service', at: '55% 25%' },
        { src: '/churches/riverbend/rb-sanctuary.jpg', alt: 'The congregation following along in their Bibles', at: '50% 40%' },
        { src: '/churches/riverbend/rb-riverside.jpg', alt: 'A small group with open Bibles on a deck by the river', at: '50% 35%' },
      ],
      // The latest sermon keeps the open Bible until there is a teaching photo that matches Dr. Castellanos.
      sermon: { src: '/churches/riverbend/bible.jpg', alt: 'An open Bible beside a cup of coffee' },
      exterior: { src: '/churches/riverbend/rb-exterior.jpg', alt: 'Families walking up the path to the church beside the river', at: '70% center' },
      trio: [
        { src: '/churches/riverbend/door.jpg', alt: 'A greeter welcoming a family at the front doors', at: '55% 40%' },
        { src: '/churches/riverbend/coffee.jpg', alt: 'Friends laughing over coffee after the service', at: '30% 50%' },
        { src: '/churches/riverbend/kidstory.jpg', alt: 'A leader reading to a circle of children' },
      ],
      row: [
        { src: '/churches/riverbend/door.jpg', alt: 'A greeter welcoming a family at the front doors', at: '60% 50%' },
        { src: '/churches/riverbend/rb-after.jpg', alt: 'Friends laughing over coffee outside after the service', at: '48% 50%' },
        { src: '/churches/riverbend/kidstory.jpg', alt: 'A leader reading to a circle of children' },
        { src: '/churches/riverbend/rb-riverside.jpg', alt: 'A small group with open Bibles on a deck by the river', at: '48% 50%' },
        { src: '/churches/riverbend/rb-sanctuary.jpg', alt: 'The congregation following along in their Bibles', at: '42% 60%' },
        { src: '/churches/riverbend/youth.jpg', alt: 'Teenagers laughing together', at: '45% 50%' },
        { src: '/churches/riverbend/prayer.jpg', alt: 'A prayer team praying together', at: '50% 40%' },
        { src: '/churches/riverbend/pantry.jpg', alt: 'Volunteers packing food boxes', at: '55% 50%' },
      ],
      library: [
        { src: '/churches/riverbend/bible.jpg', alt: '' },
        { src: '/churches/riverbend/table.jpg', alt: '' },
        { src: '/churches/riverbend/rb-riverside.jpg', alt: '' },
        { src: '/churches/riverbend/rb-sanctuary.jpg', alt: '' },
        { src: '/churches/riverbend/rb-teaching.jpg', alt: '', at: '50% 20%' },
        { src: '/churches/riverbend/quiet.jpg', alt: '' },
      ],
    },
    logo: { mark: '/logos/riverbend-mark.png', onLight: '/logos/riverbend-on-light.png', onDark: '/logos/riverbend-on-dark.png' },
    colors: { main: '#0F5F5A', mainDeep: '#0A4A46', ink: '#10302E', accent: '#A03F27' },
  },
  daybreak: {
    slug: 'daybreak',
    name: 'Daybreak Church',
    short: 'Daybreak',
    initials: 'DC',
    town: 'Eastfield',
    street: '500 Sunrise Parkway',
    cityLine: 'Eastfield',
    phone: '(703) 555-0176',
    email: 'hello@daybreakchurch.example',
    handle: '@daybreakchurch',
    services: [
      { name: 'Sunday Worship', day: 'Sunday', time: '9:00 & 11:00 AM', note: 'Music led by a full band and practical teaching from the Bible.' },
      { ...midweek, note: 'Midweek groups for every age, and a prayer room open to anyone.' },
      { name: 'Eastfield Breakfast Club', day: 'Saturday', time: '9–11 AM', note: 'A free hot breakfast for the neighborhood. Come hungry or come to serve.' },
    ],
    kicker: 'A church for fresh starts in {town}. Join us this Sunday.',
    headline: ['New mercies.', 'Every morning.'],
    lede: 'Daybreak is a church for fresh starts. Whatever yesterday looked like, Sunday is a new day, and there is a place for you in it.',
    about: { title: 'Start again here.', paragraphs: ['We named the church after the promise that God’s mercies are new every morning. People come here tired and leave a little lighter.', 'Expect warm welcomes, music led by a full band, practical teaching from the Bible and a strong cup of coffee.'] },
    pastors: [
      { name: 'Pastor Nathan Brooks', title: 'Lead Pastor', bio: 'Nathan has led Daybreak since 2016. He is up at five most mornings and is weirdly cheerful about it.', photo: { src: '/churches/daybreak/face-nathan.jpg', alt: 'Pastor Nathan Brooks smiling outdoors at a serve day' } },
      { name: 'Pastor Simone Brooks', title: 'Teaching & Care', bio: 'Simone teaches once a month and leads the care team that follows up with every prayer request.', photo: { src: '/churches/daybreak/face-simone.jpg', alt: 'Pastor Simone Brooks smiling in the kids’ room' } },
      { name: 'Lucia Herrera', title: 'Next Steps Director', bio: 'Lucia helps new people find a group, a team and a friend in their first month.', photo: { src: '/churches/daybreak/face-lucia.jpg', alt: 'Lucia Herrera smiling in the church lobby' } },
    ],
    photos: {
      // The video header plays `clips` in turn. These three photos are used elsewhere on the site (footer tile, page headers).
      heroes: [
        { src: '/churches/daybreak/worship.jpg', alt: 'A full room worshipping under stage lights' },
        { src: '/churches/daybreak/lobby.jpg', alt: 'Friends laughing together in the lobby', at: '50% 30%' },
        { src: '/churches/daybreak/coffee.jpg', alt: 'Friends laughing over coffee', at: '40% 30%' },
      ],
      // Stand-in stock clips from Pexels (free license), eight seconds each with no sound. Swap for the church's own before a real site goes live.
      clips: ['/churches/daybreak/video/daybreak-1.mp4', '/churches/daybreak/video/daybreak-2.mp4', '/churches/daybreak/video/daybreak-3.mp4'],
      poster: '/churches/daybreak/video/daybreak-1.jpg',
      // One photo per weekly gathering, in the order of `services`.
      trio: [
        { src: '/churches/daybreak/worship.jpg', alt: 'A full room worshipping together' },
        { src: '/churches/daybreak/small-group.jpg', alt: 'A small group talking with open Bibles' },
        { src: '/churches/daybreak/mens-breakfast.jpg', alt: 'Neighbors sharing breakfast around a table' },
      ],
      // Door, lobby, congregation, coffee, quiet prayer, choir, pantry, food drive: the photo cards, banners and footer tiles draw from these in order.
      row: [
        { src: '/churches/daybreak/door.jpg', alt: 'A greeter welcoming a family at the front doors', at: '60% center' },
        { src: '/churches/daybreak/lobby.jpg', alt: 'Friends laughing together in the lobby', at: '50% 30%' },
        { src: '/churches/daybreak/congregation.jpg', alt: 'The congregation listening together', at: '40% 30%' },
        { src: '/churches/daybreak/coffee.jpg', alt: 'Friends laughing over coffee', at: '35% 40%' },
        { src: '/churches/daybreak/quiet.jpg', alt: 'Hands folded in prayer over an open journal' },
        { src: '/churches/daybreak/choir.jpg', alt: 'A gospel choir singing' },
        { src: '/churches/daybreak/pantry.jpg', alt: 'Volunteers packing food boxes', at: '50% 35%' },
        { src: '/churches/daybreak/food-drive.jpg', alt: 'Hands packing food into boxes' },
        { src: '/churches/daybreak/kidstory.jpg', alt: 'A leader reading to a circle of children' },
        { src: '/churches/daybreak/youth.jpg', alt: 'Teenagers laughing together on a couch' },
        { src: '/churches/daybreak/small-group.jpg', alt: 'A small group talking with open Bibles' },
        { src: '/churches/daybreak/prayer.jpg', alt: 'A prayer team praying together' },
      ],
      events: [
        { src: '/churches/daybreak/mens-breakfast.jpg', alt: 'Five men laughing over pancakes and coffee' },
        { src: '/churches/daybreak/food-drive.jpg', alt: 'Hands packing food into boxes' },
        { src: '/churches/daybreak/kidstory.jpg', alt: 'A leader reading to a circle of children' },
        { src: '/churches/daybreak/worship.jpg', alt: 'A full room worshipping under stage lights' },
        { src: '/churches/daybreak/coffee.jpg', alt: 'Friends laughing over coffee' },
      ],
      sermon: { src: '/churches/daybreak/lobby.jpg', alt: 'Friends laughing together in the lobby', at: '50% 30%' },
      exterior: { src: '/churches/daybreak/exterior.jpg', alt: 'Families walking up to the church on a bright morning', at: '60% center' },
      library: [
        { src: '/churches/daybreak/lobby.jpg', alt: '' },
        { src: '/churches/daybreak/worship.jpg', alt: '' },
        { src: '/churches/daybreak/mens-breakfast.jpg', alt: '' },
        { src: '/churches/daybreak/bible.jpg', alt: '' },
        { src: '/churches/daybreak/quiet.jpg', alt: '' },
        { src: '/churches/daybreak/congregation.jpg', alt: '' },
      ],
    },
    spotlights: [
      {
        slug: 'night-of-worship',
        place: 'bar',
        promo: 'Night of Worship is Friday, January 29',
        label: 'A night of music and prayer',
        title: 'Night of Worship',
        when: 'Friday, January 29, 2027 · 7:00 PM',
        where: 'Daybreak auditorium, 500 Sunrise Parkway',
        intro: 'An unhurried evening of music and prayer led by the full band. No sermon and no rush. It is also how we end our 21 days of prayer and fasting, together.',
        photo: { src: '/churches/daybreak/worship.jpg', alt: 'A full room worshipping under stage lights' },
        blocks: [
          {
            id: 'expect',
            title: 'What to expect',
            intro: 'Come as you are and stay as long as you can.',
            items: [
              { tag: '6:30 PM', title: 'Doors and coffee', text: 'The lobby opens early. Grab a coffee and find a seat anywhere.' },
              { tag: '7:00 PM', title: 'Worship', text: 'About ninety minutes of music, Scripture and quiet. Sit, stand or kneel.' },
              { tag: 'All night', title: 'Prayer', text: 'Prayer leaders stand at the front in pairs. Come forward at any point and someone will pray with you.' },
              { tag: 'Kids', title: 'Sunrise Kids', text: 'Care for birth through 5th grade in the kids’ wing. Students join us in the room.' },
            ],
          },
          {
            id: 'leaders',
            title: 'Prayer leaders',
            intro: 'We need twenty people to pray with others that night. You do not need to have done it before.',
            items: [
              { tag: 'Wednesday, January 27 · 7:00 PM', title: 'One-hour briefing', text: 'Pastor Simone and the care team walk through how the night runs and how to pray with someone well.' },
              { tag: 'Friday, January 29 · 6:00 PM', title: 'Arrive early', text: 'We pray together as a team before the doors open, then serve in pairs at the front.' },
              { tag: 'After', title: 'Follow-up', text: 'The care team follows up on every request. Your part ends when the night does.' },
            ],
          },
        ],
        signUp: {
          title: 'Be a prayer leader',
          text: 'Tell us you are in and Pastor Simone will call you this week.',
          points: ['Any member who loves to pray', 'One briefing and one evening', 'You always serve with a partner'],
          what: 'Night of Worship prayer leader',
          button: 'Count me in',
          done: 'You’re on the prayer team for the night. Pastor Simone will call you this week.',
        },
      },
      {
        slug: 'fast',
        place: 'featured',
        promo: 'Three weeks to start the year with God. Here is the plan and everything you need.',
        label: 'Church-wide fast',
        title: '21 Days of Prayer and Fasting',
        when: 'January 4–24, 2027',
        intro: 'We start every year the same way: by putting God first. For three weeks the whole church prays and fasts together, and you can join in whatever way fits your life.',
        photo: { src: '/churches/daybreak/quiet.jpg', alt: 'Hands folded in prayer over an open journal' },
        blocks: [
          {
            id: 'weeks',
            title: 'The three weeks',
            intro: 'Each week has one focus. Sundays tie it together.',
            items: [
              { tag: 'Week 1 · January 4–10', title: 'Return', text: 'Clear the noise and come back to God with honest prayer.' },
              { tag: 'Week 2 · January 11–17', title: 'Listen', text: 'Slow mornings in Scripture: one psalm and one Gospel chapter a day.' },
              { tag: 'Week 3 · January 18–24', title: 'Go', text: 'Pray for Eastfield by name: our streets, our schools and our neighbors.' },
            ],
          },
          {
            id: 'ways',
            title: 'Ways to fast',
            intro: 'Pick one and keep it for all 21 days. The point is the time it frees up for prayer.',
            items: [
              { title: 'Daniel fast', text: 'Fruits, vegetables, whole grains and water.' },
              { title: 'One meal', text: 'Skip one meal a day and pray during that time.' },
              { title: 'Screens', text: 'Set down social media and streaming. A good choice for students, and for anyone who should not change how they eat.' },
            ],
            note: 'Talk with your doctor before changing how you eat, especially if you are pregnant, nursing, managing a health condition, or have a history of disordered eating. A fast from screens counts just as much.',
          },
          {
            id: 'together',
            title: 'Pray together',
            items: [
              { tag: 'Weekdays · 6:00–7:00 AM', title: 'Morning prayer', text: 'The auditorium is open before work. Come and go as you need to.' },
              { tag: 'Wednesdays · 7:00 PM', title: 'Groups and Prayer', text: 'Midweek groups spend these three weeks praying through the week’s focus.' },
              { tag: 'Friday, January 29 · 7:00 PM', title: 'Night of Worship', text: 'We end the fast together with an evening of music and prayer.', link: { label: 'About the night', spot: 'night-of-worship' } },
            ],
          },
          {
            id: 'resources',
            title: 'Resources',
            intro: 'Sign up below and all three arrive by email before January 4.',
            items: [
              { tag: 'Guide', title: 'Fasting guide', text: 'What to eat, what to expect each week and how to pray when it gets hard.' },
              { tag: 'Plan', title: '21-day reading plan', text: 'One psalm and one Gospel chapter for every day of the fast.' },
              { tag: 'Families', title: 'Dinner-table prayer cards', text: 'One question and one short prayer for each night, written for kids.' },
            ],
          },
        ],
        signUp: {
          title: 'Get the guide and the daily prayer email',
          text: 'One short email each morning of the fast, plus the guide, the reading plan and the family cards.',
          what: '21 Days of Prayer and Fasting',
          button: 'Send me the guide',
          done: 'You’re in. The guide and the reading plan are on their way before January 4.',
        },
      },
    ],
    logo: { mark: '/logos/daybreak-mark.png', onLight: '/logos/daybreak-on-light.png', onDark: '/logos/daybreak-on-dark.png', white: '/logos/daybreak-white.png', tall: true },
    colors: { main: '#B03E08', mainDeep: '#8F3206', ink: '#1F1630', accent: '#B03E08' },
  },
  renew: {
    slug: 'renew',
    name: 'Renew City Church',
    short: 'Renew City',
    initials: 'RC',
    town: 'Brightwater',
    street: '1200 Meridian Parkway',
    cityLine: 'Brightwater',
    phone: '(301) 555-0177',
    email: 'hello@renewcitychurch.example',
    handle: '@renewcitychurch',
    services: [{ name: 'Sunday Worship', day: 'Sunday', time: '9:00 & 11:30 AM' }, midweek],
    headline: ['Renewed people.', 'Renewed city.'],
    lede: 'When Jesus changes a person, that person changes their block. One church, three locations and online.',
    about: { title: 'Vision and outreach', paragraphs: ['Renew City started in a hotel ballroom in 2011 with forty people and one conviction: when Jesus changes a person, that person changes their block. Today we meet in three locations and online. Last year we baptized more than two hundred people across our campuses, and their stories are why we do this.', 'Fifteen years later the conviction has not changed. We measure a good year by changed lives and changed streets.'] },
    pastors: [
      { name: 'Dr. Marcus Whitfield', title: 'Lead Pastor', bio: 'Dr. Whitfield founded Renew City with his mother, Camille. He teaches at all three campuses and writes the weekly study guide.', photo: { src: '/churches/renew/face-marcus.jpg', alt: 'Dr. Marcus Whitfield smiling in the lobby', at: '50% 25%' } },
      { name: 'Pastor Camille Whitfield', title: 'Co-Pastor', bio: 'Camille is Dr. Whitfield’s mother. She leads HER Circle and the care ministry, and preaches several weekends a year.', photo: { src: '/churches/renew/face-camille.jpg', alt: 'Pastor Camille Whitfield smiling in the sanctuary', at: '50% 25%' } },
      { name: 'Pastor Elena Ruiz', title: 'Campus Pastor, Linden Park', bio: 'Elena launched the Linden Park campus in 2022 and leads Renew the Block outreach across the church.', photo: { src: '/churches/renew/face-elena.jpg', alt: 'Pastor Elena Ruiz smiling in the lobby', at: '50% 25%' } },
    ],
    reasons: [
      { title: 'Jesus at the center', text: 'We believe Jesus is who he said he is, and that he still changes people.' },
      { title: 'The Bible, opened', text: 'Every Sunday we open Scripture and work through it together, slowly.' },
      { title: 'The church, sent', text: 'Faith that stays in the building is not finished. We are sent to our city.' },
    ],
    campuses: [
      { slug: 'brightwater', name: 'Brightwater', region: 'Maryland', street: '1200 Meridian Parkway, Brightwater', times: '9:00 & 11:30 AM', pastor: 0, blurb: 'Our first home and our largest campus. Both services have kids’ ministry, and students meet during the 11:30.', photo: { src: '/churches/renew/exterior.jpg', alt: 'Families walking into the Brightwater campus' } },
      { slug: 'eastfield', name: 'Eastfield', region: 'Maryland', street: '48 Carver Street, Eastfield', times: '10:00 AM', pastor: 1, blurb: 'A neighborhood campus in the old Carver Street school. One service, one room, and lunch together on first Sundays.', photo: { src: '/churches/renew/congregation.jpg', alt: 'The congregation standing and singing', at: '35% 30%' } },
      { slug: 'linden-park', name: 'Linden Park', region: 'Virginia', street: '310 Linden Park Drive, Linden Park', times: '10:30 AM', pastor: 2, blurb: 'Our newest campus, launched in 2022. Young families, a growing student group, and Renew the Block teams most Saturdays.', photo: { src: '/churches/renew/front-door.jpg', alt: 'A greeter welcoming a family at the doors', at: '50% 30%' } },
    ],
    online: 'Sundays online at 9:00 & 11:30 AM ET',
    promos: [
      // The first card is the welcome: when we meet and how to plan a visit. Neither card names a date that can pass.
      { small: 'Welcome to Renew City Church', top: 'Join us', big: 'this Sunday.', foot: '9:00 & 11:30 AM · Plan your visit', go: 'visit' },
      { small: 'Every January', top: '21 Days of', big: 'Prayer.', foot: 'Start the year with us' },
    ],
    tiles: [
      { title: 'Renew the Block', sub: 'Neighborhood outreach', photo: { src: '/churches/renew/exterior.jpg', alt: '' }, tone: 'gray' },
      { title: 'Second Chance', sub: 'Jail and re-entry ministry', photo: { src: '/churches/renew/prayer.jpg', alt: '' }, tone: 'gray' },
      { title: 'No one hungry', sub: 'Serving families with love and care', tone: 'teal' },
      { title: 'Roots', sub: 'Your spiritual growth pathway', photo: { src: '/churches/renew/open-bible.jpg', alt: '' }, tone: 'warm' },
    ],
    photos: {
      heroes: [{ src: '/churches/renew/coffee.jpg', alt: 'Friends laughing together after a Sunday service', at: '50% 30%' }],
      about: { src: '/churches/renew/exterior.jpg', alt: 'Families walking into the Brightwater campus' },
      aboutInset: { src: '/churches/renew/prayer.jpg', alt: 'Two people praying with a young woman' },
      sermon: { src: '/churches/renew/preaching.jpg', alt: 'Dr. Marcus Whitfield teaching with an open Bible', at: '50% 20%' },
      exterior: { src: '/churches/renew/exterior.jpg', alt: 'Families walking into the Brightwater campus' },
      library: [{ src: '/churches/renew/preaching.jpg', alt: '' }, { src: '/churches/renew/open-bible.jpg', alt: '' }, { src: '/churches/renew/choir.jpg', alt: '' }, { src: '/churches/renew/congregation.jpg', alt: '' }, { src: '/churches/renew/quiet-prayer.jpg', alt: '' }, { src: '/churches/renew/small-group.jpg', alt: '' }],
      row: [
        { src: '/churches/renew/front-door.jpg', alt: 'A greeter welcoming a family at the doors', at: '50% 30%' },
        { src: '/churches/renew/coffee.jpg', alt: 'Friends laughing together after a Sunday service', at: '40% center' },
        { src: '/churches/renew/congregation.jpg', alt: 'The congregation standing and singing', at: '35% 30%' },
        { src: '/churches/renew/quiet-prayer.jpg', alt: 'Hands folded in prayer over an open journal' },
        { src: '/churches/renew/choir.jpg', alt: 'The choir singing in blue robes' },
        { src: '/churches/renew/kids-story.jpg', alt: 'A leader reading to a circle of children' },
        { src: '/churches/renew/youth.jpg', alt: 'Teenagers laughing around a guitar' },
        { src: '/churches/renew/small-group.jpg', alt: 'A small group talking with open Bibles' },
        { src: '/churches/renew/choir.jpg', alt: 'The choir singing in blue robes' },
        { src: '/churches/renew/prayer.jpg', alt: 'Two people praying with a young woman' },
        { src: '/churches/renew/food-drive.jpg', alt: 'Volunteers packing boxes of groceries' },
        { src: '/churches/renew/mens-breakfast.jpg', alt: 'Men talking over breakfast and an open Bible' },
        { src: '/churches/renew/congregation.jpg', alt: 'The congregation standing and singing' },
        { src: '/churches/renew/open-bible.jpg', alt: 'An open Bible beside a cup of coffee' },
        { src: '/churches/renew/kids-christmas.jpg', alt: 'Children making Christmas crafts with a volunteer' },
      ],
      events: [{ src: '/churches/renew/mens-breakfast.jpg', alt: '' }, { src: '/churches/renew/food-drive.jpg', alt: '' }, { src: '/churches/renew/kids-christmas.jpg', alt: '' }, { src: '/churches/renew/youth.jpg', alt: '' }, { src: '/churches/renew/choir.jpg', alt: '' }, { src: '/churches/renew/prayer.jpg', alt: '' }],
    },
    logo: { mark: '/logos/renew-mark.png', onLight: '/logos/renew-on-light.png', onDark: '/logos/renew-on-dark.png' },
    colors: { main: '#1447E6', mainDeep: '#0F38BA', ink: '#000000', accent: '#1447E6' },
  },

  // ---------- Social ----------
  overflow: {
    slug: 'overflow',
    name: 'Overflow Church',
    short: 'Overflow',
    initials: 'OC',
    town: 'Lakeshore',
    street: '88 Canal Street, Warehouse B',
    cityLine: 'Lakeshore',
    phone: '(312) 555-0181',
    email: 'hello@overflowchurch.example',
    handle: '@overflow.church',
    services: [{ name: 'Sunday Worship', day: 'Sunday', time: '10:00 AM & 6:00 PM' }, midweek, { name: 'Pour Out (city outreach)', day: 'Saturday', time: '9–11 AM' }],
    headline: ['More than', 'enough.'],
    lede: 'Overflow is a church in a warehouse for people who thought church wasn’t for them. Loud worship, honest talk, good coffee.',
    about: { title: 'Filled up to pour out.', paragraphs: ['We believe God gives more than enough grace, and that it is meant to spill over into this city.', 'Half of us are new to faith. Ask anything. Sit in the back. Follow along online until you are ready to walk in.'] },
    pastors: [
      { name: 'Pastor Malik Jensen', title: 'Lead Pastor', bio: 'Malik started Overflow in a coffee shop in 2021. He still pulls shots on Sunday mornings.', photo: { src: '/churches/overflow/face-malik.jpg', alt: 'Pastor Malik Jensen smiling in the worship space', at: '50% 20%' } },
      { name: 'Pastor Tori Jensen', title: 'Worship & Creative', bio: 'Tori leads the worship team and every camera you see on Sunday.', photo: { src: '/churches/overflow/face-tori.jpg', alt: 'Pastor Tori Jensen smiling in the kids’ room', at: '50% 20%' } },
      { name: 'Daniela Cruz', title: 'Community Pastor', bio: 'Daniela runs groups, Pour Out and the 6 PM service.', photo: { src: '/churches/overflow/face-daniela.jpg', alt: 'Daniela Cruz smiling in the lobby', at: '50% 20%' } },
    ],
    photos: {
      // The header shows these in turn. A church's own site plays the photos or clips staff upload to "Homepage header".
      heroes: [
        { src: '/churches/overflow/worship.jpg', alt: 'People worshipping under warm stage lights', at: '70% center' },
        { src: '/churches/overflow/worship-night.jpg', alt: 'A crowd with hands raised at a night of worship' },
      ],
      // The header plays these clips in turn, in place of the photos above. Stand-in stock clips, eight seconds each with no sound. Swap for the church's own before a real site goes live.
      clips: ['/churches/overflow/video/overflow-1.mp4', '/churches/overflow/video/overflow-2.mp4', '/churches/overflow/video/overflow-3.mp4'],
      poster: '/churches/overflow/video/overflow-1.jpg',
      sermon: { src: '/churches/overflow/worship.jpg', alt: '', at: '70% center' },
      library: [
        { src: '/churches/overflow/worship.jpg', alt: '', at: '70% center' },
        { src: '/churches/overflow/worship-night.jpg', alt: '' },
        { src: '/churches/overflow/bible.jpg', alt: '' },
        { src: '/churches/overflow/quiet.jpg', alt: '' },
        { src: '/churches/overflow/small-group.jpg', alt: '' },
        { src: '/churches/overflow/coffee.jpg', alt: '' },
      ],
      // Numbered set used across the pages (same order as Bloom's): 0 door, 1 coffee, 2 worship, 3 quiet prayer, 4 worship night,
      // 5 kids, 6 youth, 7 small group, 8 worship night, 9 prayer team, 10 pantry, 11 serve team, 12 baptism, 13 open Bible, 14 food drive.
      row: [
        { src: '/churches/overflow/door.jpg', alt: 'A greeter welcoming a family at the doors', at: '60% center' },
        { src: '/churches/overflow/coffee.jpg', alt: 'Friends laughing over coffee', at: '35% center' },
        { src: '/churches/overflow/worship.jpg', alt: 'People worshipping under warm stage lights', at: '72% center' },
        { src: '/churches/overflow/quiet.jpg', alt: 'Hands folded in prayer over an open journal' },
        { src: '/churches/overflow/worship-night.jpg', alt: 'A crowd with hands raised at a night of worship' },
        { src: '/churches/overflow/kids.jpg', alt: 'A leader reading to a circle of children' },
        { src: '/churches/overflow/youth.jpg', alt: 'Teenagers laughing together on a couch' },
        { src: '/churches/overflow/small-group.jpg', alt: 'A small group talking with open Bibles' },
        { src: '/churches/overflow/worship-night.jpg', alt: 'A crowd with hands raised at a night of worship' },
        { src: '/churches/overflow/prayer.jpg', alt: 'A prayer team praying together' },
        { src: '/churches/overflow/pantry.jpg', alt: 'Volunteers packing food boxes' },
        { src: '/churches/overflow/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' },
        { src: '/churches/overflow/baptism.jpg', alt: 'A young man smiling as he comes up out of the water' },
        { src: '/churches/overflow/bible.jpg', alt: 'An open Bible beside a cup of coffee' },
        { src: '/churches/overflow/food-drive.jpg', alt: 'Hands packing food into boxes' },
      ],
      events: [
        { src: '/churches/overflow/coffee.jpg', alt: 'Friends laughing over coffee', at: '35% center' },
        { src: '/churches/overflow/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' },
        { src: '/churches/overflow/small-group.jpg', alt: 'A small group talking with open Bibles' },
        { src: '/churches/overflow/kids.jpg', alt: 'A leader reading to a circle of children' },
        { src: '/churches/overflow/baptism.jpg', alt: 'A young man smiling as he comes up out of the water' },
      ],
      social: [
        { src: '/churches/overflow/baptism.jpg', alt: 'A young man smiling as he comes up out of the water' },
        { src: '/churches/overflow/kids.jpg', alt: 'A leader reading to a circle of children' },
        { src: '/churches/overflow/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' },
        { src: '/churches/overflow/bible.jpg', alt: 'An open Bible beside a cup of coffee' },
      ],
      covers: [
        { src: '/churches/overflow/worship.jpg', alt: '', at: '70% center' },
        { src: '/churches/overflow/worship-night.jpg', alt: '' },
        { src: '/churches/overflow/bible.jpg', alt: '' },
        { src: '/churches/overflow/quiet.jpg', alt: '' },
        { src: '/churches/overflow/small-group.jpg', alt: '' },
      ],
    },
    logo: { mark: '/logos/overflow-mark.png', onLight: '/logos/overflow-on-light.png', onDark: '/logos/overflow-on-dark.png' },
    colors: { main: '#C2185B', mainDeep: '#9E1249', ink: '#0D0B14', accent: '#C2185B' },
  },
  bloom: {
    slug: 'bloom',
    name: 'Bloom City Church',
    short: 'Bloom City',
    initials: 'BC',
    town: 'Garden Heights',
    street: '310 Magnolia Avenue',
    cityLine: 'Garden Heights',
    phone: '(404) 555-0133',
    email: 'hello@bloomcitychurch.example',
    handle: '@bloomcitychurch',
    services: [
      { name: 'Sunday Worship', day: 'Sunday', time: '9:30 & 11:30 AM', note: 'Bright, joyful worship, a message for real life and the donut wall after.' },
      { ...midweek, note: 'Midweek groups for every age, and a prayer room that is open to anyone.' },
      { name: 'Garden Heights Gives', day: 'Saturday', time: '9–11 AM', note: 'Groceries and a hot meal for our neighbors. Come to receive or come to serve.' },
    ],
    kicker: 'Joyful, come-as-you-are · {town}',
    headline: ['Planted here.', 'Growing together.'],
    lede: 'Bloom City is a joyful, come-as-you-are church for every generation. There is a seat, a snack and a small group with your name on it.',
    about: { title: 'Where you’re planted, you’ll bloom.', paragraphs: ['We are a church of young families, college students and great-grandmothers who all sit together on purpose.', 'Sundays are bright and a little silly in the best way. Stay for the donut wall.'] },
    pastors: [
      { name: 'Pastor Bianca Reyes', title: 'Lead Pastor', bio: 'Bianca preaches with a whiteboard marker in one hand. She and Mateo have four kids and one very large dog.', photo: { src: '/churches/bloom/face-bianca.jpg', alt: 'Pastor Bianca Reyes smiling in the lobby, holding a marker', at: '50% 20%' } },
      { name: 'Pastor Mateo Reyes', title: 'Executive Pastor', bio: 'Mateo keeps the lights on, the teams happy and the donut wall stocked.', photo: { src: '/churches/bloom/face-mateo.jpg', alt: 'Pastor Mateo Reyes smiling in the lobby with his arms folded', at: '50% 20%' } },
      { name: 'Hannah Osei', title: 'Next Gen Director', bio: 'Hannah leads Seedlings and Wildflower Youth with 60 volunteers.', photo: { src: '/churches/bloom/face-hannah.jpg', alt: 'Hannah Osei smiling in the kids’ room', at: '50% 20%' } },
    ],
    photos: {
      // The header shows these three in turn. A church's own site plays the photos or clips staff upload to "Homepage header".
      heroes: [
        { src: '/churches/bloom/hero-1.jpg', alt: 'A full sanctuary clapping and laughing during worship', at: '50% 40%' },
        { src: '/churches/bloom/hero-2.jpg', alt: 'A great-grandmother hugging a college student in the lobby', at: '50% 35%' },
        { src: '/churches/bloom/hero-3.jpg', alt: 'Kids and volunteers running out of the church doors on serve day', at: '50% 45%' },
      ],
      about: { src: '/churches/bloom/door.jpg', alt: 'A greeter welcoming a family at the front doors', at: '60% center' },
      aboutInset: { src: '/churches/bloom/coffee.jpg', alt: 'Friends laughing over coffee after the service', at: '35% center' },
      sermon: { src: '/churches/bloom/stage-bianca.jpg', alt: 'Pastor Bianca Reyes teaching beside a whiteboard', at: '50% 25%' },
      exterior: { src: '/churches/bloom/exterior.jpg', alt: 'The church building on a sunny day', at: '60% center' },
      library: [
        { src: '/churches/bloom/stage-bianca.jpg', alt: '', at: '50% 25%' },
        { src: '/churches/bloom/front-row.jpg', alt: '' },
        { src: '/churches/bloom/stage-mateo.jpg', alt: '', at: '50% 25%' },
        { src: '/churches/bloom/family.jpg', alt: '', at: '50% 30%' },
        { src: '/churches/bloom/small-group.jpg', alt: '' },
        { src: '/churches/bloom/coffee.jpg', alt: '' },
      ],
      trio: [
        { src: '/churches/bloom/front-row.jpg', alt: 'The front row singing and clapping' },
        { src: '/churches/bloom/small-group.jpg', alt: 'A small group talking with open Bibles' },
        { src: '/churches/bloom/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' },
      ],
      // Numbered set used across the pages: 0 door, 1 coffee, 2 front row, 3 quiet prayer, 4 congregation, 5 kids,
      // 6 youth, 7 small group, 8 choir, 9 prayer team, 10 pantry, 11 serve team, 12 baptism, 13 open Bible, 14 family.
      row: [
        { src: '/churches/bloom/door.jpg', alt: 'A greeter welcoming a family at the front doors', at: '60% center' },
        { src: '/churches/bloom/coffee.jpg', alt: 'Friends laughing over coffee', at: '35% center' },
        { src: '/churches/bloom/front-row.jpg', alt: 'The front row singing and clapping' },
        { src: '/churches/bloom/quiet.jpg', alt: 'Hands folded in prayer over an open journal' },
        { src: '/churches/bloom/congregation.jpg', alt: 'The congregation worshipping together', at: '40% 30%' },
        { src: '/churches/bloom/kids.jpg', alt: 'Children dancing in a bright kids’ room' },
        { src: '/churches/bloom/youth.jpg', alt: 'Teenagers laughing together on a couch' },
        { src: '/churches/bloom/small-group.jpg', alt: 'A small group talking with open Bibles' },
        { src: '/churches/bloom/choir.jpg', alt: 'A gospel choir singing' },
        { src: '/churches/bloom/prayer.jpg', alt: 'A prayer team praying together' },
        { src: '/churches/bloom/pantry.jpg', alt: 'Volunteers packing food boxes' },
        { src: '/churches/bloom/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' },
        { src: '/churches/bloom/baptism.jpg', alt: 'A young man smiling as he comes up out of the water' },
        { src: '/churches/bloom/bible.jpg', alt: 'An open Bible beside a cup of coffee' },
        { src: '/churches/bloom/family.jpg', alt: 'Three generations of a family laughing in the lobby', at: '50% 30%' },
      ],
      events: [
        { src: '/churches/bloom/coffee.jpg', alt: 'Friends laughing over coffee' },
        { src: '/churches/bloom/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' },
        { src: '/churches/bloom/kids.jpg', alt: 'Children dancing in a bright kids’ room' },
        { src: '/churches/bloom/family.jpg', alt: 'Three generations of a family laughing in the lobby', at: '50% 30%' },
        { src: '/churches/bloom/baptism.jpg', alt: 'A young man smiling as he comes up out of the water' },
      ],
      social: [
        { src: '/churches/bloom/baptism.jpg', alt: 'A young man smiling as he comes up out of the water' },
        { src: '/churches/bloom/kids.jpg', alt: 'Children dancing in a bright kids’ room' },
        { src: '/churches/bloom/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' },
        { src: '/churches/bloom/bible.jpg', alt: 'An open Bible beside a cup of coffee' },
      ],
      covers: [
        { src: '/churches/bloom/stage-bianca.jpg', alt: '', at: '52% 20%' },
        { src: '/churches/bloom/worship-night.jpg', alt: '' },
        { src: '/churches/bloom/stage-mateo.jpg', alt: '', at: '48% 20%' },
        { src: '/churches/bloom/family.jpg', alt: '', at: '50% 30%' },
        { src: '/churches/bloom/small-group.jpg', alt: '' },
      ],
    },
    logo: { mark: '/logos/bloom-mark.png', onLight: '/logos/bloom-on-light.png', onDark: '/logos/bloom-on-dark.png', tall: true },
    colors: { main: '#3244BE', mainDeep: '#27359B', ink: '#1F2147', accent: '#BC3B69' },
  },
  anthem: {
    slug: 'anthem',
    name: 'Anthem Church',
    short: 'Anthem',
    initials: 'AC',
    town: 'Union Park',
    street: '1200 Foundry Row',
    cityLine: 'Union Park',
    phone: '(615) 555-0109',
    email: 'hello@anthemchurch.example',
    handle: '@anthem.church',
    services: [{ name: 'Sunday Worship', day: 'Sunday', time: '9:00 & 11:00 AM' }, midweek, { name: 'Foundry Row Free Store', day: 'Saturday', time: '9–11 AM' }],
    headline: ['Sing it', 'like you', 'mean it.'],
    lede: 'Anthem is a church that writes its own songs and sings them loud. Come for a Sunday, stay for a rehearsal.',
    about: { title: 'One voice. One name.', paragraphs: ['Music is how this church prays. Our worship collective writes, records and releases songs for the Sunday gathering and for your Tuesday commute.', 'You do not have to sing well. You only have to show up.'] },
    pastors: [
      { name: 'Pastor Isaiah Cole', title: 'Lead Pastor', bio: 'Isaiah preaches short and plays bass badly. He has led Anthem since day one.', photo: { src: '/churches/anthem/face-isaiah.jpg', alt: 'Pastor Isaiah Cole smiling in the worship room, a bass guitar behind him', at: '50% 20%' } },
      { name: 'Ruth Navarro', title: 'Worship Pastor', bio: 'Ruth leads the Anthem Collective and produced all three of its albums.', photo: { src: '/churches/anthem/face-ruth.jpg', alt: 'Ruth Navarro smiling in the worship room beside a keyboard', at: '50% 20%' } },
      { name: 'Pastor Ben Adeyemi', title: 'Discipleship', bio: 'Ben leads groups and baptism classes and will happily explain the bridge of any hymn.', photo: { src: '/churches/anthem/face-ben.jpg', alt: 'Pastor Ben Adeyemi smiling in the lobby, holding a Bible', at: '50% 20%' } },
    ],
    photos: {
      // The header shows this photo. A church's own site plays the photos or clips staff upload to "Homepage header".
      heroes: [{ src: '/churches/anthem/hero-1.jpg', alt: 'A full room worshipping, hands raised toward the stage', at: '60% 40%' }],
      // The black-and-white band behind the headline. A stand-in shared with another sample church until Anthem has its own.
      about: { src: '/churches/anthem/worship-night.jpg', alt: 'A crowd with hands raised at a night of worship' },
      sermon: { src: '/churches/anthem/worship.jpg', alt: '', at: '70% center' },
      library: [{ src: '/churches/anthem/worship.jpg', alt: '', at: '70% center' }, { src: '/churches/anthem/clip-worship.jpg', alt: '' }, { src: '/churches/anthem/bible.jpg', alt: '' }, { src: '/churches/anthem/quiet.jpg', alt: '' }, { src: '/churches/anthem/small-group.jpg', alt: '' }, { src: '/churches/anthem/coffee.jpg', alt: '' }],
      // Numbered set used across the pages (same order as Bloom's): 0 door, 1 coffee, 2 worship, 3 quiet prayer, 4 worship night,
      // 5 kids, 6 youth, 7 small group, 8 worship night, 9 prayer team, 10 pantry, 11 serve team, 12 baptism, 13 open Bible, 14 food drive.
      row: [
        { src: '/churches/anthem/door.jpg', alt: 'A greeter welcoming a family at the doors', at: '60% center' },
        { src: '/churches/anthem/coffee.jpg', alt: 'Friends laughing over coffee', at: '35% center' },
        { src: '/churches/anthem/hero-1.jpg', alt: 'A full room worshipping, hands raised toward the stage', at: '60% 40%' },
        { src: '/churches/anthem/quiet.jpg', alt: 'Hands folded in prayer over an open journal' },
        { src: '/churches/anthem/clip-worship.jpg', alt: 'A crowd with hands raised at a night of worship' },
        { src: '/churches/anthem/kids-room.jpg', alt: 'A leader and children singing with tambourines and shakers in the kids’ room' },
        { src: '/churches/anthem/students.jpg', alt: 'Students singing around a guitar with pizza on the table' },
        { src: '/churches/anthem/small-group.jpg', alt: 'A small group talking with open Bibles' },
        { src: '/churches/anthem/worship-night.jpg', alt: 'A crowd with hands raised at a night of worship' },
        { src: '/churches/anthem/prayer.jpg', alt: 'A prayer team praying together' },
        { src: '/churches/anthem/pantry.jpg', alt: 'Volunteers packing food boxes' },
        { src: '/churches/anthem/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' },
        { src: '/churches/anthem/baptism.jpg', alt: 'A young man smiling as he comes up out of the water' },
        { src: '/churches/anthem/bible.jpg', alt: 'An open Bible beside a cup of coffee' },
        { src: '/churches/anthem/food-drive.jpg', alt: 'Hands packing food into boxes' },
      ],
      events: [{ src: '/churches/anthem/coffee.jpg', alt: 'Friends laughing over coffee', at: '35% center' }, { src: '/churches/anthem/clip-worship.jpg', alt: 'A crowd with hands raised at a night of worship' }, { src: '/churches/anthem/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' }, { src: '/churches/anthem/hero-1.jpg', alt: 'A full room worshipping', at: '60% 40%' }, { src: '/churches/anthem/baptism.jpg', alt: 'A young man smiling as he comes up out of the water' }],
      social: [{ src: '/churches/anthem/baptism.jpg', alt: 'A young man smiling as he comes up out of the water' }, { src: '/churches/anthem/kids-room.jpg', alt: 'Children singing with tambourines and shakers' }, { src: '/churches/anthem/serve-team.jpg', alt: 'A serve team in bright T-shirts smiling together' }, { src: '/churches/anthem/bible.jpg', alt: 'An open Bible beside a cup of coffee' }],
      covers: [{ src: '/churches/anthem/worship.jpg', alt: '', at: '70% center' }, { src: '/churches/anthem/clip-worship.jpg', alt: '' }, { src: '/churches/anthem/bible.jpg', alt: '' }, { src: '/churches/anthem/quiet.jpg', alt: '' }, { src: '/churches/anthem/small-group.jpg', alt: '' }],
    },
    logo: { mark: '/logos/anthem-mark.png', onLight: '/logos/anthem-on-light.png', onDark: '/logos/anthem-on-dark.png' },
    colors: { main: '#111111', mainDeep: '#000000', ink: '#111111', accent: '#6B5A00' },
  },
  mosaic: {
    slug: 'mosaic',
    name: 'Mosaic City Church',
    short: 'Mosaic',
    initials: 'MC',
    town: 'Calder Park',
    street: '27 Union Square West',
    cityLine: 'Calder Park',
    phone: '(202) 555-0163',
    email: 'hello@mosaiccity.example',
    handle: '@mosaiccity',
    services: [{ name: 'Worship and Mosaic Kids', day: 'Sunday', time: '10 AM & 12 PM' }, midweek, { name: 'Union Square Meals', day: 'Saturday', time: '9–11 AM' }],
    headline: ['Many pieces.', 'One family.'],
    lede: 'Mosaic is forty nationalities, four generations and one Jesus. Come see what God makes when everybody brings their piece.',
    about: { title: 'Every piece belongs.', paragraphs: ['We meet in a converted print shop on Union Square. On any Sunday you will hear four languages in the lobby and one song in the room.', 'We believe the church should look like the city it loves. So we eat together, tell our stories out loud and make room at the front for voices that are usually at the back.'] },
    pastors: [
      { name: 'Pastor Sofia Mendes', title: 'Lead Pastor', bio: 'Sofia grew up six blocks from the church. She preaches in English and Portuguese, sometimes in the same sentence.', photo: { src: '/churches/mosaic/face-sofia.jpg', alt: 'Pastor Sofia Mendes smiling in the lobby', at: '50% 25%' } },
      { name: 'Pastor James Lin', title: 'Teaching & Groups', bio: 'James oversees small groups and the Tuesday-night Bible class that keeps outgrowing its room.', photo: { src: '/churches/mosaic/face-james.jpg', alt: 'Pastor James Lin smiling in the lobby', at: '50% 25%' } },
      { name: 'Andre Baptiste', title: 'Worship & Creative', bio: 'Andre leads worship and the creative team behind every clip and graphic you see here.', photo: { src: '/churches/mosaic/face-andre.jpg', alt: 'Andre Baptiste smiling in the lobby', at: '50% 25%' } },
    ],
    reasons: [
      { title: 'Every piece belongs', text: 'No one is here by accident, and no one is extra.' },
      { title: 'One Jesus', text: 'We believe Jesus is who he said he is, in every language we sing in.' },
      { title: 'For the city', text: 'A church that looks like its neighborhood should also show up for it.' },
    ],
    stats: [{ n: 40, label: 'nationalities in one room' }, { n: 4, label: 'languages in the lobby' }],
    photos: {
      heroes: [{ src: '/churches/mosaic/baptism.jpg', alt: 'A baptism on Sunday morning', at: '40% 30%' }, { src: '/churches/mosaic/youth.jpg', alt: 'Students laughing together at youth night' }, { src: '/churches/mosaic/kids-story.jpg', alt: 'Children listening to a Bible story' }, { src: '/churches/mosaic/serve-team.jpg', alt: 'The serve team in bright shirts', at: '50% 25%' }],
      about: { src: '/churches/mosaic/congregation.jpg', alt: 'Sunday worship at Mosaic City', at: '35% 30%' },
      aboutInset: { src: '/churches/mosaic/coffee.jpg', alt: 'Friends talking after service' },
      sermon: { src: '/churches/mosaic/clip-worship.jpg', alt: 'Hands raised in worship', at: '50% 30%' },
      exterior: { src: '/churches/mosaic/exterior.jpg', alt: 'Families walking into the church' },
      library: [{ src: '/churches/mosaic/preaching.jpg', alt: '' }, { src: '/churches/mosaic/open-bible.jpg', alt: '' }, { src: '/churches/mosaic/choir.jpg', alt: '' }, { src: '/churches/mosaic/congregation.jpg', alt: '' }, { src: '/churches/mosaic/quiet-prayer.jpg', alt: '' }, { src: '/churches/mosaic/small-group.jpg', alt: '' }],
      row: [
        { src: '/churches/mosaic/coffee.jpg', alt: 'Friends talking after service', at: '40% center' },
        { src: '/churches/mosaic/coffee.jpg', alt: 'Friends talking after service', at: '40% center' },
        { src: '/churches/mosaic/congregation.jpg', alt: 'Sunday worship at Mosaic City', at: '35% 30%' },
        { src: '/churches/mosaic/quiet-prayer.jpg', alt: 'Hands folded in prayer over an open journal' },
        { src: '/churches/mosaic/clip-worship.jpg', alt: 'Hands raised in worship' },
        { src: '/churches/mosaic/kids-story.jpg', alt: 'Children listening to a Bible story' },
        { src: '/churches/mosaic/youth.jpg', alt: 'Students laughing together at youth night' },
        { src: '/churches/mosaic/small-group.jpg', alt: 'A small group around a table' },
        { src: '/churches/mosaic/choir.jpg', alt: 'The choir singing in blue robes' },
        { src: '/churches/mosaic/prayer.jpg', alt: 'Two people praying with a young woman' },
        { src: '/churches/mosaic/pantry.jpg', alt: 'Volunteers packing grocery bags' },
        { src: '/churches/mosaic/serve-team.jpg', alt: 'The serve team in bright shirts' },
        { src: '/churches/mosaic/baptism.jpg', alt: 'A baptism on Sunday morning' },
        { src: '/churches/mosaic/open-bible.jpg', alt: 'An open Bible beside a cup of coffee' },
        { src: '/churches/mosaic/kids-christmas.jpg', alt: 'Children making Christmas crafts with a volunteer' },
      ],
      events: [{ src: '/churches/mosaic/mens-breakfast.jpg', alt: '' }, { src: '/churches/mosaic/food-drive.jpg', alt: '' }, { src: '/churches/mosaic/kids-christmas.jpg', alt: '' }, { src: '/churches/mosaic/choir.jpg', alt: '' }],
      social: [{ src: '/churches/mosaic/baptism.jpg', alt: 'A baptism on Sunday morning' }, { src: '/churches/mosaic/kids-story.jpg', alt: 'Children listening to a Bible story' }, { src: '/churches/mosaic/serve-team.jpg', alt: 'The serve team in bright shirts' }, { src: '/churches/mosaic/open-bible.jpg', alt: 'An open Bible beside a cup of coffee' }],
      covers: [{ src: '/churches/mosaic/clip-speaker.jpg', alt: '' }, { src: '/churches/mosaic/clip-worship.jpg', alt: '' }, { src: '/churches/mosaic/preaching.jpg', alt: '' }, { src: '/churches/mosaic/choir.jpg', alt: '' }, { src: '/churches/mosaic/congregation.jpg', alt: '' }],
    },
    logo: { mark: '/logos/mosaic-mark.png', onLight: '/logos/mosaic-on-light.png', onDark: '/logos/mosaic-on-dark-cream.png' },
    colors: { main: '#9C0445', mainDeep: '#7D0337', ink: '#1E1530', accent: '#9C0445' },
  },
}

export const asChurch = (v: unknown): ChurchSlug | null => {
  const s = String(v ?? '').trim().toLowerCase()
  return s in CHURCHES ? (s as ChurchSlug) : null
}

/** The names that fill {church}, {short} and {town} in the site's built-in wording (English and Spanish). */
export type ChurchNames = { church: string; short: string; town: string }
export const namesOf = (c: Church): ChurchNames => ({ church: c.name, short: c.short, town: c.town })
export const fillNames = (s: string, n: ChurchNames) =>
  s.indexOf('{') < 0 ? s : s.replace(/\{(church|short|town)\}/g, (_, k: keyof ChurchNames) => n[k])
