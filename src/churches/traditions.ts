/**
 * Church traditions. A church picks its tradition in the setup (or later in Brand & Church Details), and
 * the words, the worship day, the starting service list, the ministry ideas, the beliefs screen and the
 * back office calendar follow it. Every plan has this.
 *
 * These are starting points, not rules: every word can still be changed by the church. Where a family of
 * churches differs inside itself (Lutheran service names, for one), the most common wording is the default
 * and the others are offered one tap away.
 *
 * No server imports here: the setup screens (client) read this file too.
 */

export type TraditionKey =
  | 'nondenom' | 'evangelical' | 'baptist' | 'methodist' | 'ame' | 'holiness' | 'pentecostal' | 'cogic'
  | 'lutheran' | 'presbyterian' | 'congregational' | 'episcopal' | 'catholic' | 'orthodox'
  | 'adventist' | 'seventhday' | 'churchofchrist' | 'disciples' | 'anabaptist' | 'friends'
  | 'salvation' | 'messianic' | 'other'

/** Which church-year dates the back office calendar marks. */
export type YearKind = 'full' | 'main' | 'orthodox' | 'none'

type Row = { name: string; day: string }
type Idea = { name: string; tagline: string; meets: string }
type BeliefItem = { title: string; text: string; refs: string }

export type Tradition = {
  key: TraditionKey
  label: string
  /** Church bodies in this family, so someone can find theirs by typing its name. */
  includes: string
  group: string
  /** The weekday of the main gathering. */
  day: 'Sunday' | 'Saturday'
  /** What that day is called: Sunday, Sabbath, Shabbat. */
  dayName: string
  /** Names for the main gathering, most common first. */
  serviceNames: string[]
  /** The everyday word: "after service", "after Mass", "after meeting". */
  serviceWord: string
  /** Sunday School, Sabbath School, Faith Formation… */
  school: string
  /** Pastor, Priest, Minister… (and the plural, lower case). */
  leader: string
  leaders: string
  /** church, parish, meeting, corps, congregation */
  home: string
  /** What the talk is called: message, sermon, homily. Empty = leave the design's wording. */
  sermon: '' | 'sermon' | 'homily'
  communion: string
  giving: string
  /** The services the "Where and when" screen starts with. Times are left for the church. */
  services: Row[]
  /** Ministries offered first on the ministries screen. */
  ministries: Idea[]
  /** The family's own statement of faith, by name, and a first line for the beliefs page. */
  statement?: { name: string; intro: string }
  /** False where the general starting statement would not say what this family teaches. */
  starter: boolean
  /** Changes to the general starting statement: an item with a title already in it replaces that one, otherwise it is added. */
  starterItems?: BeliefItem[]
  year: YearKind
  /** Plain-words list of what choosing this changes, shown under the picker. */
  facts: string[]
}

const sunday = (name = 'Sunday Worship'): Row => ({ name, day: 'Sunday' })
const midweek = (name = 'Bible Study'): Row => ({ name, day: 'Wednesday' })
const idea = (name: string, tagline: string, meets = ''): Idea => ({ name, tagline, meets })

const ORDINANCES: BeliefItem = { title: 'Baptism and the Lord’s Supper', text: 'Jesus gave his church two ordinances. Baptism is the immersion of a believer in water, a public sign of new life in Christ. The Lord’s Supper remembers his body and blood, given for us.', refs: 'Matthew 28:19; Romans 6:3–4; 1 Corinthians 11:23–26' }
const SACRAMENTS: BeliefItem = { title: 'The sacraments', text: 'Jesus gave his church two sacraments, baptism and Holy Communion. In them God’s grace is at work in us.', refs: 'Matthew 28:19; 1 Corinthians 11:23–26' }
const SPIRIT_BAPTISM: BeliefItem = { title: 'Baptism in the Holy Spirit', text: 'We believe in the baptism in the Holy Spirit, given to believers as power for life and service, and in the gifts of the Spirit at work in the church today.', refs: 'Acts 1:8; Acts 2:4; 1 Corinthians 12:4–11' }

const base = {
  day: 'Sunday' as const,
  dayName: 'Sunday',
  serviceNames: ['Sunday Worship'],
  serviceWord: 'service',
  school: 'Sunday School',
  leader: 'Pastor',
  leaders: 'pastors',
  home: 'church',
  sermon: '' as const,
  communion: 'Communion',
  giving: 'Tithes and offerings',
  services: [sunday()],
  ministries: [] as Idea[],
  starter: true,
  year: 'main' as YearKind,
}

export const TRADITIONS: Tradition[] = [
  {
    ...base,
    key: 'nondenom',
    label: 'Non-denominational',
    includes: 'Independent, Bible church, community church, Calvary Chapel, Vineyard',
    group: 'Non-denominational and evangelical',
    facts: ['Worship day: Sunday.', 'Words used: pastor, service, message, small groups.', 'Calendar marks Palm Sunday, Good Friday, Easter, Pentecost and Christmas.'],
  },
  {
    ...base,
    key: 'evangelical',
    label: 'Evangelical',
    includes: 'Evangelical Free (EFCA), Evangelical Covenant, Christian and Missionary Alliance, Free Will, Bible Fellowship',
    group: 'Non-denominational and evangelical',
    services: [sunday(), midweek('Groups and Prayer')],
    facts: ['Worship day: Sunday.', 'Words used: pastor, service, message, small groups.', 'Calendar marks Palm Sunday, Good Friday, Easter, Pentecost and Christmas.'],
  },
  {
    ...base,
    key: 'baptist',
    label: 'Baptist',
    includes: 'Southern Baptist, National Baptist, American Baptist, Missionary Baptist, Progressive National Baptist, Free Will Baptist, independent Baptist',
    group: 'Baptist',
    sermon: 'sermon',
    communion: 'the Lord’s Supper',
    services: [{ name: 'Sunday School', day: 'Sunday' }, sunday('Morning Worship'), midweek('Prayer Meeting and Bible Study')],
    serviceNames: ['Morning Worship', 'Sunday Worship', 'Worship Service'],
    ministries: [idea('Sunday School', 'Bible classes for every age', 'Sundays · before worship'), idea('Deacons', 'Caring for our church family'), idea('Missions', 'Praying, giving and going'), idea('Vacation Bible School', 'A week of Bible fun each summer', 'Summer')],
    statement: { name: 'your confession of faith (many Southern Baptist churches use the Baptist Faith and Message)', intro: 'These are the beliefs at the center of our church. If you would like to talk about any of them, ask a pastor.' },
    starterItems: [ORDINANCES],
    facts: ['Worship day: Sunday, with Sunday School before worship and a midweek prayer meeting.', 'Words used: pastor, deacons, sermon, the Lord’s Supper.', 'The beliefs starter speaks of two ordinances: believer’s baptism by immersion and the Lord’s Supper.'],
  },
  {
    ...base,
    key: 'methodist',
    label: 'Methodist',
    includes: 'United Methodist (UMC), Global Methodist, Free Methodist',
    group: 'Methodist and Wesleyan',
    sermon: 'sermon',
    communion: 'Holy Communion',
    services: [{ name: 'Sunday School', day: 'Sunday' }, sunday()],
    ministries: [idea('Sunday School', 'Classes for every age', 'Sundays'), idea('Confirmation', 'Youth preparing to profess their faith'), idea('Choir', 'Leading worship in song', 'Weekly rehearsal'), idea('Missions', 'Serving our neighbors near and far')],
    statement: { name: 'the Articles of Religion and the Confession of Faith', intro: 'We are a Methodist church. With Christians everywhere we confess the faith of the Apostles’ Creed.' },
    starterItems: [SACRAMENTS],
    year: 'full',
    facts: ['Worship day: Sunday.', 'Words used: pastor, sermon, Holy Communion, sacraments.', 'Calendar follows the church year: Advent, Ash Wednesday, Lent, Holy Week, Easter, Pentecost.'],
  },
  {
    ...base,
    key: 'ame',
    label: 'African Methodist',
    includes: 'African Methodist Episcopal (AME), AME Zion, Christian Methodist Episcopal (CME)',
    group: 'Methodist and Wesleyan',
    school: 'Church School',
    sermon: 'sermon',
    communion: 'Holy Communion',
    services: [{ name: 'Church School', day: 'Sunday' }, sunday('Morning Worship'), midweek()],
    serviceNames: ['Morning Worship', 'Sunday Worship'],
    ministries: [idea('Church School', 'Bible classes for every age', 'Sundays · before worship'), idea('Women’s Missionary Society', 'Missions and service'), idea('Young People’s Division', 'Children and youth in mission'), idea('Lay Organization', 'Training and serving as lay members'), idea('Choir', 'Leading worship in song', 'Weekly rehearsal')],
    statement: { name: 'the Articles of Religion', intro: 'We are part of the Methodist family. With Christians everywhere we confess the faith of the Apostles’ Creed.' },
    starterItems: [SACRAMENTS],
    year: 'full',
    facts: ['Worship day: Sunday, with Church School before worship.', 'Words used: pastor, Church School, Holy Communion.', 'Ministry ideas include the Women’s Missionary Society, the Young People’s Division and the Lay Organization.', 'Calendar follows the church year.'],
  },
  {
    ...base,
    key: 'holiness',
    label: 'Wesleyan and Holiness',
    includes: 'Church of the Nazarene, The Wesleyan Church, Church of God (Anderson)',
    group: 'Methodist and Wesleyan',
    sermon: 'sermon',
    services: [{ name: 'Sunday School', day: 'Sunday' }, sunday(), midweek('Prayer and Bible Study')],
    ministries: [idea('Sunday School', 'Classes for every age', 'Sundays'), idea('Missions', 'Praying, giving and going')],
    statement: { name: 'your Articles of Faith', intro: 'These are the beliefs at the center of our church. If you would like to talk about any of them, ask a pastor.' },
    starterItems: [SACRAMENTS],
    facts: ['Worship day: Sunday.', 'Words used: pastor, sermon, Communion.', 'Calendar marks Palm Sunday, Good Friday, Easter, Pentecost and Christmas.'],
  },
  {
    ...base,
    key: 'pentecostal',
    label: 'Pentecostal and charismatic',
    includes: 'Assemblies of God, Church of God (Cleveland), Foursquare, Apostolic, United Pentecostal (UPCI), Pentecostal Holiness, Full Gospel',
    group: 'Pentecostal',
    services: [sunday(), midweek('Midweek Service')],
    ministries: [idea('Prayer and Intercession', 'Praying for our church and city'), idea('Missions', 'Praying, giving and going')],
    statement: { name: 'your statement of faith (the Assemblies of God call theirs the 16 Fundamental Truths)', intro: 'These are the beliefs at the center of our church. If you would like to talk about any of them, ask a pastor.' },
    starterItems: [SPIRIT_BAPTISM],
    facts: ['Worship day: Sunday, with a midweek service.', 'Words used: pastor, service, message.', 'The beliefs starter adds the baptism in the Holy Spirit and the gifts of the Spirit.', 'Calendar marks Pentecost along with Easter and Christmas.'],
  },
  {
    ...base,
    key: 'cogic',
    label: 'Church of God in Christ',
    includes: 'COGIC',
    group: 'Pentecostal',
    sermon: 'sermon',
    services: [{ name: 'Sunday School', day: 'Sunday' }, sunday('Morning Worship'), midweek()],
    serviceNames: ['Morning Worship', 'Sunday Worship'],
    ministries: [idea('Sunday School', 'Bible classes for every age', 'Sundays · before worship'), idea('YPWW', 'Young People Willing Workers'), idea('Women’s Department', 'Women serving together'), idea('Missions', 'Serving near and far'), idea('Evangelism', 'Sharing the good news')],
    statement: { name: 'the COGIC statement of faith', intro: 'These are the beliefs at the center of our church. If you would like to talk about any of them, ask a pastor.' },
    starterItems: [SPIRIT_BAPTISM],
    facts: ['Worship day: Sunday, with Sunday School before worship.', 'Words used: pastor, elder, Sunday School.', 'Ministry ideas include YPWW, the Women’s Department, Missions and Evangelism.'],
  },
  {
    ...base,
    key: 'lutheran',
    label: 'Lutheran',
    includes: 'ELCA, Lutheran Church–Missouri Synod (LCMS), Wisconsin Synod (WELS), NALC, LCMC',
    group: 'Lutheran',
    serviceNames: ['Divine Service', 'Holy Communion', 'Sunday Worship'],
    sermon: 'sermon',
    communion: 'Holy Communion',
    home: 'congregation',
    services: [sunday('Divine Service'), { name: 'Sunday School and Bible Class', day: 'Sunday' }],
    ministries: [idea('Sunday School', 'Classes for children', 'Sundays'), idea('Confirmation', 'Youth learning the catechism'), idea('Altar Guild', 'Preparing the altar for worship'), idea('Choir', 'Leading worship in song', 'Weekly rehearsal')],
    statement: { name: 'the Lutheran Confessions (the Book of Concord)', intro: 'We are a Lutheran congregation. We confess the Apostles’, Nicene and Athanasian Creeds and teach according to the Lutheran Confessions.' },
    starter: false,
    year: 'full',
    facts: ['Worship day: Sunday. The service starts as “Divine Service”; “Holy Communion” and “Sunday Worship” are one tap away.', 'Words used: pastor, congregation, sermon, Holy Communion.', 'The beliefs screen points to the creeds and the Lutheran Confessions.', 'Calendar follows the church year, with Reformation Day.'],
  },
  {
    ...base,
    key: 'presbyterian',
    label: 'Presbyterian and Reformed',
    includes: 'PC(USA), PCA, EPC, ECO, Orthodox Presbyterian, Christian Reformed (CRC), Reformed Church in America (RCA)',
    group: 'Presbyterian and Reformed',
    sermon: 'sermon',
    communion: 'the Lord’s Supper',
    services: [{ name: 'Sunday School', day: 'Sunday' }, sunday()],
    ministries: [idea('Sunday School', 'Classes for every age', 'Sundays'), idea('Deacons', 'Caring for people in need'), idea('Choir', 'Leading worship in song', 'Weekly rehearsal'), idea('Missions', 'Serving near and far')],
    statement: { name: 'your confessions (many use the Westminster Confession of Faith or the Heidelberg Catechism)', intro: 'These are the beliefs at the center of our church. If you would like to talk about any of them, ask a pastor.' },
    starterItems: [{ title: 'The sacraments', text: 'Jesus gave his church two sacraments, baptism and the Lord’s Supper. They are signs and seals of God’s promises to us.', refs: 'Matthew 28:19; 1 Corinthians 11:23–26' }],
    year: 'full',
    facts: ['Worship day: Sunday.', 'Words used: pastor, elders, deacons, sermon, the Lord’s Supper.', 'Calendar follows the church year, with Reformation Day.'],
  },
  {
    ...base,
    key: 'congregational',
    label: 'Congregational',
    includes: 'United Church of Christ (UCC), Conservative Congregational (CCCC), NACCC',
    group: 'Presbyterian and Reformed',
    sermon: 'sermon',
    services: [sunday(), { name: 'Church School', day: 'Sunday' }],
    school: 'Church School',
    ministries: [idea('Church School', 'Classes for children and youth', 'Sundays'), idea('Choir', 'Leading worship in song', 'Weekly rehearsal'), idea('Missions and Outreach', 'Serving our neighbors')],
    year: 'full',
    facts: ['Worship day: Sunday.', 'Words used: pastor, sermon, Communion.', 'Calendar follows the church year.'],
  },
  {
    ...base,
    key: 'episcopal',
    label: 'Episcopal and Anglican',
    includes: 'The Episcopal Church, Anglican Church in North America (ACNA), Church of England, Reformed Episcopal',
    group: 'Anglican',
    serviceNames: ['Holy Eucharist', 'Holy Communion', 'Sunday Worship'],
    leader: 'Priest',
    leaders: 'clergy',
    home: 'parish',
    sermon: 'sermon',
    communion: 'the Holy Eucharist',
    giving: 'Stewardship and offerings',
    services: [sunday('Holy Eucharist')],
    ministries: [idea('Sunday School', 'Classes for children', 'Sundays'), idea('Altar Guild', 'Preparing the altar for worship'), idea('Acolytes', 'Young people serving at the altar'), idea('Choir', 'Leading worship in song', 'Weekly rehearsal'), idea('Outreach', 'Serving our neighbors')],
    statement: { name: 'the Apostles’ and Nicene Creeds and the Book of Common Prayer', intro: 'We are part of the Anglican family of churches. Our faith is the faith of the Apostles’ and Nicene Creeds, and we pray it together in the Book of Common Prayer.' },
    starter: false,
    year: 'full',
    facts: ['Worship day: Sunday. The service starts as “Holy Eucharist”.', 'Words used: clergy, rector, parish, sermon, Eucharist.', 'The beliefs screen points to the creeds and the Book of Common Prayer.', 'Calendar follows the church year.'],
  },
  {
    ...base,
    key: 'catholic',
    label: 'Catholic',
    includes: 'Roman Catholic, Eastern Catholic',
    group: 'Catholic and Orthodox',
    serviceNames: ['Sunday Mass', 'Mass'],
    serviceWord: 'Mass',
    school: 'Faith Formation',
    leader: 'Priest',
    leaders: 'priests',
    home: 'parish',
    sermon: 'homily',
    communion: 'the Eucharist',
    giving: 'Offertory and stewardship',
    services: [{ name: 'Saturday Vigil Mass', day: 'Saturday' }, sunday('Sunday Mass'), { name: 'Daily Mass', day: 'Monday to Friday' }, { name: 'Confession', day: 'Saturday' }],
    ministries: [idea('Faith Formation', 'Learning the faith at every age'), idea('OCIA (RCIA)', 'For adults becoming Catholic'), idea('Youth Ministry', 'Middle and high school'), idea('Altar Servers', 'Serving at Mass'), idea('Music Ministry', 'Choir and cantors', 'Weekly rehearsal'), idea('St. Vincent de Paul', 'Help for neighbors in need')],
    statement: { name: 'the Nicene Creed and the Catechism of the Catholic Church', intro: 'We are a Catholic parish. We profess the faith of the Nicene Creed, handed on by the Church and set out in the Catechism of the Catholic Church.' },
    starter: false,
    year: 'full',
    facts: ['Words used: Mass, Mass times, parish, priest, homily, the Eucharist.', 'Starts with a Saturday Vigil Mass, Sunday Mass, Daily Mass and Confession; add your times.', 'Ministry ideas include Faith Formation, OCIA, Altar Servers and St. Vincent de Paul.', 'The beliefs screen points to the Creed and the Catechism. Calendar follows the liturgical year.'],
  },
  {
    ...base,
    key: 'orthodox',
    label: 'Orthodox',
    includes: 'Greek Orthodox, Antiochian, Orthodox Church in America (OCA), Russian, Serbian, Coptic, Ethiopian, Armenian',
    group: 'Catholic and Orthodox',
    serviceNames: ['Divine Liturgy'],
    school: 'Church School',
    leader: 'Priest',
    leaders: 'clergy',
    home: 'parish',
    sermon: 'homily',
    communion: 'Holy Communion',
    giving: 'Stewardship',
    services: [{ name: 'Great Vespers', day: 'Saturday' }, { name: 'Matins (Orthros)', day: 'Sunday' }, sunday('Divine Liturgy')],
    ministries: [idea('Church School', 'Teaching the faith to children', 'Sundays'), idea('Choir', 'Singing the services'), idea('Altar Servers', 'Serving in the altar'), idea('Youth', 'Teens growing in the faith')],
    statement: { name: 'the Nicene Creed', intro: 'We are an Orthodox Christian parish. We hold the faith of the Nicene Creed, as the Church has confessed it from the beginning.' },
    starter: false,
    year: 'orthodox',
    facts: ['Words used: Divine Liturgy, parish, priest, homily.', 'Starts with Great Vespers on Saturday, Matins and the Divine Liturgy on Sunday.', 'Calendar uses the Orthodox date of Pascha, with Great Lent, Holy Week and Pentecost counted from it.', 'The beliefs screen points to the Nicene Creed.'],
  },
  {
    ...base,
    key: 'adventist',
    label: 'Seventh-day Adventist',
    includes: 'SDA, Adventist',
    group: 'Sabbath-keeping (Saturday)',
    day: 'Saturday',
    dayName: 'Sabbath',
    serviceNames: ['Divine Worship', 'Sabbath Worship', 'Worship Service'],
    school: 'Sabbath School',
    sermon: 'sermon',
    services: [{ name: 'Sabbath School', day: 'Saturday' }, { name: 'Divine Worship', day: 'Saturday' }, midweek('Prayer Meeting')],
    ministries: [idea('Sabbath School', 'Bible study for every age', 'Sabbaths · before worship'), idea('Pathfinders', 'Ages 10 to 15'), idea('Adventurers', 'Ages 4 to 9'), idea('Adventist Youth', 'Teens and young adults', 'Sabbath afternoons'), idea('Community Services', 'Serving neighbors in need'), idea('Health Ministries', 'Whole-person health')],
    statement: { name: 'the 28 Fundamental Beliefs', intro: 'We are a Seventh-day Adventist church. Our teaching is summed up in the 28 Fundamental Beliefs of the Seventh-day Adventist Church. Here are some of them in brief.' },
    starterItems: [
      { title: 'The Sabbath', text: 'God rested on the seventh day and set it apart. We keep the Sabbath from Friday sunset to Saturday sunset as a day of rest, worship and service.', refs: 'Genesis 2:1–3; Exodus 20:8–11; Mark 2:27–28' },
      { title: 'Baptism and the Lord’s Supper', text: 'Baptism is by immersion and follows a personal decision to follow Jesus. In the Lord’s Supper we remember his body and blood, and we wash one another’s feet as he taught.', refs: 'Matthew 28:19; Romans 6:3–4; John 13:14–15; 1 Corinthians 11:23–26' },
    ],
    year: 'none',
    facts: ['Worship day: Saturday, called Sabbath everywhere on your site and in your back office.', 'Starts with Sabbath School, Divine Worship and a midweek Prayer Meeting.', 'Ministry ideas include Pathfinders, Adventurers, Adventist Youth and Community Services.', 'The beliefs starter adds the Sabbath and points to the 28 Fundamental Beliefs.', 'Calendar highlights Sabbath, from Friday sunset to Saturday sunset.'],
  },
  {
    ...base,
    key: 'seventhday',
    label: 'Seventh Day Baptist and Church of God (Seventh Day)',
    includes: 'Seventh Day Baptist, Church of God (Seventh Day), other Sabbath-keeping churches',
    group: 'Sabbath-keeping (Saturday)',
    day: 'Saturday',
    dayName: 'Sabbath',
    serviceNames: ['Sabbath Worship', 'Worship Service'],
    school: 'Sabbath School',
    sermon: 'sermon',
    communion: 'the Lord’s Supper',
    services: [{ name: 'Sabbath School', day: 'Saturday' }, { name: 'Sabbath Worship', day: 'Saturday' }],
    ministries: [idea('Sabbath School', 'Bible study for every age', 'Sabbaths · before worship')],
    starterItems: [
      { title: 'The Sabbath', text: 'God rested on the seventh day and set it apart. We keep the seventh-day Sabbath as a day of rest and worship.', refs: 'Genesis 2:1–3; Exodus 20:8–11; Mark 2:27–28' },
      ORDINANCES,
    ],
    year: 'none',
    facts: ['Worship day: Saturday, called Sabbath everywhere on your site and in your back office.', 'Starts with Sabbath School and Sabbath Worship.', 'The beliefs starter adds the Sabbath.', 'Calendar highlights Sabbath.'],
  },
  {
    ...base,
    key: 'churchofchrist',
    label: 'Churches of Christ',
    includes: 'Church of Christ, a cappella',
    group: 'Restoration (Stone-Campbell)',
    serviceNames: ['Worship', 'Worship Assembly', 'Sunday Worship'],
    school: 'Bible Class',
    leader: 'Minister',
    leaders: 'ministers and elders',
    home: 'congregation',
    sermon: 'sermon',
    communion: 'the Lord’s Supper',
    giving: 'Contribution',
    services: [{ name: 'Bible Classes', day: 'Sunday' }, sunday('Worship'), midweek()],
    ministries: [idea('Bible Classes', 'Study for every age', 'Sundays and Wednesdays'), idea('Youth Group', 'Middle and high school'), idea('Benevolence', 'Help for people in need'), idea('Missions', 'Supporting the work near and far')],
    statement: { name: 'the New Testament itself', intro: 'We want to be simply Christians, with the New Testament as our guide. Here is what you can expect to hear taught among us.' },
    starter: false,
    year: 'none',
    facts: ['Worship day: Sunday, with Bible classes and a Wednesday Bible study.', 'Words used: minister, elders, congregation, sermon, the Lord’s Supper.', 'No general creed is offered on the beliefs screen; you write what is taught among you.', 'The calendar does not add church-year dates.'],
  },
  {
    ...base,
    key: 'disciples',
    label: 'Christian Church',
    includes: 'Christian Church (Disciples of Christ), independent Christian Churches',
    group: 'Restoration (Stone-Campbell)',
    sermon: 'sermon',
    communion: 'the Lord’s Supper',
    home: 'congregation',
    leader: 'Minister',
    leaders: 'ministers',
    services: [{ name: 'Sunday School', day: 'Sunday' }, sunday()],
    ministries: [idea('Sunday School', 'Classes for every age', 'Sundays'), idea('Missions', 'Serving near and far')],
    facts: ['Worship day: Sunday, with the Lord’s Supper each week.', 'Words used: minister, elders, congregation, sermon.'],
  },
  {
    ...base,
    key: 'anabaptist',
    label: 'Mennonite and Brethren',
    includes: 'Mennonite Church USA, Mennonite Brethren, Church of the Brethren, Brethren in Christ',
    group: 'Anabaptist and Friends',
    sermon: 'sermon',
    home: 'congregation',
    services: [{ name: 'Sunday School', day: 'Sunday' }, sunday()],
    ministries: [idea('Sunday School', 'Classes for every age', 'Sundays'), idea('Service and Missions', 'Serving in the name of Christ'), idea('Peace and Justice', 'Living out the way of Jesus')],
    statement: { name: 'your confession of faith', intro: 'These are the beliefs at the center of our congregation. If you would like to talk about any of them, ask a pastor.' },
    facts: ['Worship day: Sunday.', 'Words used: pastor, congregation, sermon.'],
  },
  {
    ...base,
    key: 'friends',
    label: 'Friends (Quaker)',
    includes: 'Religious Society of Friends, Friends United Meeting, Evangelical Friends, Friends General Conference',
    group: 'Anabaptist and Friends',
    serviceNames: ['Meeting for Worship'],
    serviceWord: 'meeting',
    school: 'First Day School',
    leader: 'Clerk',
    leaders: 'clerks',
    home: 'meeting',
    communion: '',
    giving: 'Contributions',
    services: [sunday('Meeting for Worship'), { name: 'First Day School', day: 'Sunday' }],
    ministries: [idea('First Day School', 'Religious education for children', 'Sundays'), idea('Ministry and Counsel', 'Care for worship and for one another'), idea('Peace and Social Concerns', 'Putting our testimonies to work')],
    statement: { name: 'your Faith and Practice', intro: 'Friends have no written creed. Here is what you can expect when you worship with us.' },
    starter: false,
    year: 'none',
    facts: ['Words used: meeting, Meeting for Worship, clerk, First Day School.', 'If your meeting has a pastor, you can reword “clerk” wherever it appears.', 'No creed is offered on the beliefs screen.', 'The calendar does not add church-year dates.'],
  },
  {
    ...base,
    key: 'salvation',
    label: 'The Salvation Army',
    includes: 'Salvation Army corps',
    group: 'Other Christian traditions',
    serviceNames: ['Holiness Meeting', 'Sunday Worship'],
    serviceWord: 'meeting',
    leader: 'Corps Officer',
    leaders: 'corps officers',
    home: 'corps',
    communion: '',
    services: [{ name: 'Sunday School', day: 'Sunday' }, sunday('Holiness Meeting')],
    ministries: [idea('Sunday School', 'Classes for every age', 'Sundays'), idea('Songsters', 'The corps choir'), idea('Band', 'Brass and music ministry'), idea('Home League', 'Fellowship and service for women'), idea('Corps Cadets', 'Discipleship for teens'), idea('Social Services', 'Practical help for neighbors')],
    statement: { name: 'the eleven Doctrines of The Salvation Army', intro: 'We are a corps of The Salvation Army. Our faith is set out in the Army’s eleven doctrines.' },
    starter: false,
    facts: ['Words used: corps, corps officers, Holiness Meeting.', 'Ministry ideas include Songsters, Band, Home League and Corps Cadets.', 'The beliefs screen points to the eleven doctrines.'],
  },
  {
    ...base,
    key: 'messianic',
    label: 'Messianic',
    includes: 'Messianic Jewish congregation, Messianic fellowship',
    group: 'Sabbath-keeping (Saturday)',
    day: 'Saturday',
    dayName: 'Shabbat',
    serviceNames: ['Shabbat Service'],
    school: 'Shabbat School',
    leader: 'Rabbi',
    leaders: 'rabbi and elders',
    home: 'congregation',
    communion: '',
    services: [{ name: 'Erev Shabbat', day: 'Friday' }, { name: 'Shabbat Service', day: 'Saturday' }],
    ministries: [idea('Shabbat School', 'Teaching for children', 'Shabbat mornings'), idea('Torah Study', 'Studying the weekly portion')],
    starter: false,
    year: 'none',
    facts: ['Worship day: Saturday, called Shabbat everywhere on your site and in your back office.', 'Starts with Erev Shabbat on Friday and a Shabbat Service on Saturday.', 'Words used: rabbi, elders, congregation.', 'The calendar highlights Shabbat. The biblical feasts are not added yet; add them as events.'],
  },
  {
    ...base,
    key: 'other',
    label: 'Something else, or we’d rather not say',
    includes: 'Not listed, other, none',
    group: 'Other Christian traditions',
    facts: ['Starts with the general wording: Sunday, pastor, service. Change any of it as you go.'],
  },
]

export const DEFAULT_TRADITION: TraditionKey = 'nondenom'
const BY_KEY = Object.fromEntries(TRADITIONS.map((t) => [t.key, t])) as Record<TraditionKey, Tradition>

export const asTradition = (v: unknown): TraditionKey => (typeof v === 'string' && v in BY_KEY ? (v as TraditionKey) : DEFAULT_TRADITION)
export const traditionOf = (v: unknown): Tradition => BY_KEY[asTradition(v)]

/** True when nothing about the wording differs from the designs as written. */
export const isPlain = (t: Tradition) => t.dayName === 'Sunday' && t.leaders === 'pastors' && t.serviceWord === 'service' && t.sermon !== 'homily'

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const leaderOne = (t: Tradition) => t.leader.toLowerCase()

/**
 * A built-in line, in this tradition's words. Used for the site's wording (under the church's own edits) and
 * for the back office's labels and help (`office`). Lines with nothing to change come back untouched.
 */
export function reword(t: Tradition, line: string, office = false): string {
  if (isPlain(t) && t.serviceNames[0] === 'Sunday Worship') return line
  let s = line
  s = s.replace(/\bSunday Worship\b/g, t.serviceNames[0]).replace(/\bSunday School\b/g, t.school)
  if (t.dayName !== 'Sunday') s = s.replace(/\bSunday\b(?! School)/g, t.dayName).replace(/\bSundays\b/g, `${t.dayName}s`)
  if (t.leaders !== 'pastors') {
    s = s
      .replace(/\bPastors and leaders\b/g, `${cap(t.leaders.split(' and ')[0])} and leaders`)
      .replace(/\b(Meet|meet) (our|the) pastors\b/g, `$1 $2 ${t.leaders}`)
      .replace(/\bOur pastors\b/g, `Our ${t.leaders}`)
      .replace(/\b(our|the|Your|your) pastors\b/g, `$1 ${t.leaders}`)
      .replace(/\bpastors\b/g, t.leaders)
      .replace(/\bPastors\b(?! [A-Z])/g, cap(t.leaders))
      .replace(/\ba ({short} )?pastor\b/g, (_m, short: string | undefined) => `${/^[aeiou]/.test(leaderOne(t)) && !short ? 'an' : 'a'} ${short ?? ''}${leaderOne(t)}`)
      .replace(/\bpastor\b/g, leaderOne(t))
  }
  if (t.serviceWord !== 'service') {
    const w = t.serviceWord
    s = s
      .replace(/\bService times\b/g, `${cap(w)} times`)
      .replace(/\bservice times\b/g, `${w} times`)
      .replace(/\b(Choose|Which|Next live|a|each|every|after|before|during) services?\b/g, (m, lead: string) => (m.endsWith('services') ? m : `${lead === 'a' && /^[aeiou]/i.test(w) ? 'an' : lead} ${w}`))
  }
  if (t.sermon === 'homily') {
    // In the back office "message" also means a note from a visitor or to a team, so only the talk is renamed there.
    s = office
      ? s.replace(/\b(week’s|Sunday’s|Sabbath’s|latest) message\b/g, '$1 homily').replace(/\b[Ss]ermons\b/g, (m) => (m[0] === 'S' ? 'Homilies' : 'homilies')).replace(/\b[Ss]ermon\b/g, (m) => (m[0] === 'S' ? 'Homily' : 'homily'))
      : s.replace(/\b[Mm]essages\b|\b[Ss]ermons\b/g, (m) => (/^[MS]/.test(m) ? 'Homilies' : 'homilies')).replace(/\b[Mm]essage\b|\b[Ss]ermon\b/g, (m) => (/^[MS]/.test(m) ? 'Homily' : 'homily'))
  }
  else if (t.sermon === 'sermon') s = s.replace(/\b(Sunday|Sabbath)’s message\b/g, '$1’s sermon').replace(/\bWatch (a|the|the latest) message\b/g, 'Watch $1 sermon').replace(/\bWatch (more|the latest) messages\b/g, 'Watch $1 sermons')
  return s
}

/** The general starting statement, adjusted for a tradition. Null where it would not fit. */
export function starterBeliefs<B extends { title: string; text: string; refs: string }>(t: Tradition, general: B[]): BeliefItem[] | null {
  if (!t.starter) return null
  const out: BeliefItem[] = general.map((b) => ({ title: b.title, text: b.text, refs: b.refs }))
  for (const item of t.starterItems ?? []) {
    // The general statement's line on baptism and communion gives way to the tradition's own.
    const at = out.findIndex((b) => b.title === item.title || (/baptism|sacrament/i.test(item.title) && /baptism/i.test(b.title)))
    if (at >= 0) out[at] = item
    else out.splice(Math.max(0, out.length - 1), 0, item)
  }
  return out
}

// ---------- The church year, for the back office calendar ----------

const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d))
const plus = (d: Date, days: number) => new Date(d.getTime() + days * 86400000)

/** Easter Day in the Western churches (Gregorian reckoning). */
export function westernEaster(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1
  return utc(y, month, day)
}

/** Pascha in the Orthodox churches: the Julian reckoning, given as a date on the everyday calendar (good for 1900 to 2099). */
export function orthodoxPascha(y: number): Date {
  const a = y % 4, b = y % 7, c = y % 19
  const d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1
  return plus(utc(y, month, day), 13)
}

/** The first Sunday of Advent: the fourth Sunday before Christmas Day. */
function adventStart(y: number): Date {
  const christmas = utc(y, 12, 25)
  const back = christmas.getUTCDay() === 0 ? 7 : christmas.getUTCDay()
  return plus(christmas, -back - 21)
}

export type YearDay = { date: string; name: string }

/** The named days of one year for a tradition, as YYYY-MM-DD. */
export function churchYear(t: Tradition, y: number): YearDay[] {
  if (t.year === 'none') return []
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  const out: Array<[Date, string]> = []
  if (t.year === 'orthodox') {
    const p = orthodoxPascha(y)
    out.push([utc(y, 1, 6), 'Theophany'], [plus(p, -48), 'Great Lent begins'], [plus(p, -7), 'Palm Sunday'], [plus(p, -2), 'Holy Friday'], [p, 'Pascha'], [plus(p, 39), 'Ascension'], [plus(p, 49), 'Pentecost'], [utc(y, 8, 15), 'Dormition'], [utc(y, 12, 25), 'Nativity of Christ'])
    return out.map(([d, name]) => ({ date: iso(d), name }))
  }
  const e = westernEaster(y)
  out.push([plus(e, -7), 'Palm Sunday'], [plus(e, -2), 'Good Friday'], [e, 'Easter'], [plus(e, 49), 'Pentecost'], [utc(y, 12, 24), 'Christmas Eve'], [utc(y, 12, 25), 'Christmas Day'])
  if (t.year === 'full') {
    out.push([utc(y, 1, 6), 'Epiphany'], [plus(e, -46), 'Ash Wednesday'], [plus(e, -3), t.key === 'catholic' ? 'Holy Thursday' : 'Maundy Thursday'], [plus(e, 39), 'Ascension Day'], [plus(e, 56), 'Trinity Sunday'], [utc(y, 11, 1), 'All Saints’ Day'], [adventStart(y), 'Advent begins'])
    if (t.key === 'lutheran' || t.key === 'presbyterian') out.push([utc(y, 10, 31), 'Reformation Day'])
  }
  return out.sort((a, b) => a[0].getTime() - b[0].getTime()).map(([d, name]) => ({ date: iso(d), name }))
}

/** A guess at the tradition from a church's name ("Grace Seventh-day Adventist Church"), offered as a suggestion. */
export function guessTradition(name: string): TraditionKey | null {
  const n = ` ${name.toLowerCase().replace(/[.’']/g, '')} `
  const rules: Array<[RegExp, TraditionKey]> = [
    [/seventh[- ]day adventist|\bsda\b|adventist/, 'adventist'],
    [/seventh[- ]day baptist|church of god \(?seventh/, 'seventhday'],
    [/messianic|\bbeth\b.*yeshua|yeshua/, 'messianic'],
    [/church of god in christ|cogic/, 'cogic'],
    [/united church of christ|\bucc\b|congregational/, 'congregational'],
    [/church of christ/, 'churchofchrist'],
    [/disciples of christ|christian church/, 'disciples'],
    [/\bame\b|ame zion|african methodist|\bcme\b|christian methodist/, 'ame'],
    [/methodist|\bumc\b/, 'methodist'],
    [/nazarene|wesleyan/, 'holiness'],
    [/baptist/, 'baptist'],
    [/lutheran/, 'lutheran'],
    [/presbyterian|reformed/, 'presbyterian'],
    [/episcopal|anglican/, 'episcopal'],
    [/orthodox|coptic/, 'orthodox'],
    [/catholic|\bparish\b|our lady|sacred heart|\bbasilica\b/, 'catholic'],
    [/assembly of god|assemblies of god|pentecostal|apostolic|foursquare|full gospel|tabernacle of praise/, 'pentecostal'],
    [/mennonite|brethren/, 'anabaptist'],
    [/friends meeting|quaker|monthly meeting/, 'friends'],
    [/salvation army/, 'salvation'],
  ]
  for (const [re, key] of rules) if (re.test(n)) return key
  return null
}

/** Example words for the "who leads" screen. */
export function leaderExample(t: Tradition): { name: string; title: string; first: string } {
  const by: Partial<Record<TraditionKey, [string, string, string]>> = {
    catholic: ['Father Michael Rossi', 'Pastor', 'your pastor'],
    orthodox: ['Father John Petros', 'Priest', 'your priest'],
    episcopal: ['The Rev. Jordan Ellis', 'Rector', 'your rector'],
    churchofchrist: ['Jordan Ellis', 'Minister', 'your minister'],
    disciples: ['Jordan Ellis', 'Minister', 'your minister'],
    friends: ['Jordan Ellis', 'Clerk of the Meeting', 'your clerk'],
    salvation: ['Captain Jordan Ellis', 'Corps Officer', 'your corps officers'],
    messianic: ['Rabbi Jordan Ellis', 'Rabbi', 'your rabbi'],
  }
  const [name, title, first] = by[t.key] ?? ['Pastor Jordan Ellis', 'Lead Pastor', 'your lead pastor']
  return { name, title, first }
}
