/**
 * The "Our pastors and what we believe" page (/beliefs).
 *
 * SAMPLE_BELIEFS is the sample statement every sample church shows, and the starting point the setup offers a
 * church that has none written down. PASTOR_STORIES holds the sample pastors' longer bios, by name.
 * A church made in setup shows its own: the statement from Brand & Church Details (church.beliefs) and each
 * leader's "Longer story".
 */
import type { Church } from './churches'

export type Belief = { title: string; text: string; refs: string[] }

export const BELIEFS_INTRO = 'These are the beliefs at the center of our church. If you would like to talk about any of them, ask a pastor. We love these conversations.'

/**
 * The shape of the page in each design. "wide" is an open, editorial page with a row of section links;
 * "cards" is a dark, centered header with the beliefs as a grid of picture cards; "column" is the reading
 * column with side cards, and each of those designs draws its list its own way.
 */
export const BELIEFS_LAYOUT: Record<string, 'wide' | 'cards' | 'column'> = {
  daybreak: 'wide', bloom: 'wide', renew: 'wide', mosaic: 'wide',
  summit: 'cards', overflow: 'cards', anthem: 'cards', riverbend: 'cards',
  cedar: 'column', lantern: 'column', meadow: 'column', hearth: 'column',
}

/** What this church's page will show. A sample church shows the sample statement; a church from setup shows its own, or none. */
export function beliefsFor(church: Church): { intro: string; items: Belief[] } | null {
  if (church.fromSetup) return church.beliefs?.items.length ? { intro: church.beliefs.intro, items: church.beliefs.items } : null
  return { intro: BELIEFS_INTRO, items: SAMPLE_BELIEFS }
}

/** A leader's longer story as paragraphs: the church's own where written, the sample's for a sample pastor. */
export function storyFor(church: Church, leader: { name: string; story?: string }): string[] {
  const own = (leader.story ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  if (own.length || church.fromSetup) return own
  return PASTOR_STORIES[leader.name] ?? []
}

/**
 * The words on the button under a design's pastors, or null when there is nothing more to read:
 * a church from setup with no statement and no longer stories gets no button and no page.
 */
export function beliefsButton(church: Church, leaders: Array<{ name: string; story?: string }>): string | null {
  const stories = leaders.some((l) => storyFor(church, l).length > 0)
  if (beliefsFor(church)) return leaders.length ? 'Their stories and what we believe' : 'What we believe'
  return stories ? 'Read their stories' : null
}


export const SAMPLE_BELIEFS: Belief[] = [
  { title: 'God', text: 'There is one God, who has always existed as Father, Son and Holy Spirit. He made everything, holds everything together and is good in all he does.', refs: ['Genesis 1:1', 'Deuteronomy 6:4', 'Matthew 28:19'] },
  { title: 'Jesus Christ', text: 'Jesus is the Son of God, fully God and fully human. He was born of a virgin, lived without sin, died on the cross for our sins, rose bodily from the dead and will come again.', refs: ['John 1:1–14', '1 Corinthians 15:3–4', 'Acts 1:11'] },
  { title: 'The Holy Spirit', text: 'The Holy Spirit lives in everyone who follows Jesus. He comforts, guides and changes us, and gives each believer gifts for serving others.', refs: ['John 14:16–17', 'Acts 1:8', '1 Corinthians 12:4–7'] },
  { title: 'The Bible', text: 'The Bible is God’s Word. It is true and trustworthy, and it has the final say in what we believe and how we live.', refs: ['2 Timothy 3:16–17', 'Psalm 119:105'] },
  { title: 'People', text: 'Every person is made in the image of God and is deeply loved by him. All of us have sinned, and sin separates us from God.', refs: ['Genesis 1:27', 'Romans 3:23'] },
  { title: 'Salvation', text: 'Salvation is a gift of God’s grace. It cannot be earned. It is received by trusting in Jesus, who forgives our sin and makes us new.', refs: ['Ephesians 2:8–9', 'John 3:16', 'Romans 10:9'] },
  { title: 'The Church', text: 'The church is the family of everyone who follows Jesus. We gather to worship, grow together, serve our neighbors and share the good news.', refs: ['Acts 2:42–47', 'Ephesians 4:11–16', 'Matthew 28:19–20'] },
  { title: 'Baptism and communion', text: 'Jesus gave his church two practices. Baptism is a public sign of new life in him. Communion remembers his body and blood, given for us.', refs: ['Matthew 28:19', '1 Corinthians 11:23–26'] },
  { title: 'Our hope', text: 'Jesus will return, raise the dead and make all things new. Those who belong to him will live with him forever.', refs: ['John 14:1–3', 'Revelation 21:1–5'] },
]

/** The sample pastors' longer stories, by name. Sample wording, with invented details. */
export const PASTOR_STORIES: Record<string, string[]> = {
  'Pastors Jacob & Renee Walker': [
    'Jacob grew up in Maple Grove and met Renee at a church work day, where she was running the paint crew and he was mostly in the way. They came to Cedar Hill as youth leaders and were called as lead pastors twelve years ago.',
    'They share the preaching, usually a few weeks each, and they open their home for dinner with new families on the first Friday of every month. They have three children and a porch that is never empty.',
  ],
  'Rev. Daniel Okafor': [
    'Daniel came to Maple Grove for graduate school and stayed for the church. He was ordained at Cedar Hill and has led small groups and care ministries for seven years.',
    'He visits members in the hospital every week and trains the care team that brings meals, rides and company. He and his wife, Ada, lead a group for young couples in their living room.',
  ],
  'Marcus Reed': [
    'Marcus was in the Cedar Hill youth group himself. After college he came home, started volunteering on Wednesday nights and joined the staff four years ago.',
    'He believes teenagers can handle real questions and real Scripture. On Saturdays he coaches middle school basketball at the rec center.',
  ],
  'Rev. Thomas Avery': [
      'Tom grew up two towns over and first walked into Lantern Street as a seminary intern. He came back nine years ago as senior pastor and has preached through most of the New Testament since.',
      'Before ministry he taught high school history for six years, which is why his sermons come with dates. He and his wife, Ellen, have two grown daughters. On Saturdays you will find him in the chapel garden, which supplies the Harbor Table every week.',
  ],
  'Rev. Grace Lindqvist': [
      'Grace joined the staff in 2019 after a decade as a hospital chaplain. She leads pastoral care, visits members who cannot get to church and trains the volunteers who do the same.',
      'She leads the Wednesday evening prayer service and teaches the membership class each spring and fall. Grace is the person to call when life gets hard. She will come.',
  ],
  'Naomi Carter': [
      'Naomi has directed the choir for twelve years. She trained as a concert organist and still gives a recital in the chapel each Advent.',
      'She started the children’s choir in 2021 and believes anyone can learn to sing. Rehearsals are Thursdays at 7:00, and new voices are always welcome.',
  ],
  'Pastor Jordan Ellis': [
    'Jordan was a middle school science teacher when he and Amara started a Bible study in their apartment. Eleven friends became forty, and New Meadow held its first Sunday service in the school gym.',
    'He preaches in plain language and leaves room for questions afterward. He still coaches rec soccer on Saturdays and knows most of Fairbrook’s eight-year-olds by name.',
  ],
  'Amara Ellis': [
    'Amara worked as a pediatric nurse before New Meadow began. She built Meadow Kids from one borrowed classroom into a ministry with rooms for every age.',
    'Every volunteer who serves with children is trained and background-checked, and she leads that training herself. She and Jordan have two daughters.',
  ],
  'Sam Whitlock': [
    'Sam found New Meadow through a Serve Day at the food pantry and came back the next Sunday. He joined the staff two years later.',
    'He matches people to small groups by neighborhood and schedule, and he plans the four Fairbrook Serve Days each year. He has not missed one yet.',
  ],
  'Pastor Ben Calloway': [
    'Ben grew up on a farm outside Willow Bend and worked as a carpenter before going to seminary in his thirties. He came to Hearthside eight years ago.',
    'He preaches through books of the Bible, one passage at a time. He built the communion table the church uses, and he smokes the brisket for the fall picnic every year.',
  ],
  'Pastor Denise Calloway': [
    'Denise taught kindergarten for fifteen years before joining the staff. She leads the prayer team that meets every Tuesday morning.',
    'She visits every new family in their first month, usually with a loaf of bread. She and Ben have been married twenty-two years and have three sons.',
  ],
  'Daniel Kim': [
    'Daniel started as a volunteer in the nursery while he was in college. He has led Hearth Kids and Embers Youth for five years.',
    'He writes a short note to every child on their birthday and takes the youth group on a service trip each summer.',
  ],
  'Pastor Andre Whitfield': [
      'Andre and his wife, Monique, moved to Ridgemont in 2014 to lead a church of ninety people. Today Summit City gathers in three services, and he still stands at the door after each one.',
      'He writes the church’s yearly reading plan and coaches his son’s basketball team. His favorite sermons are the ones that end with a next step you can take by Friday.',
  ],
  'Pastor Lena Morales': [
      'Lena spent twelve years in hospital administration before joining the staff in 2018. She leads the team behind three services, forty groups and every volunteer schedule.',
      'If something at Summit City runs on time, Lena built the system. She also teaches the Next Steps class on the first Sunday of each month.',
  ],
  'Chris Tan': [
      'Chris came to Summit City as a college student and never left. Since 2019 he has trained every group leader himself.',
      'He believes nobody should do faith alone, and he will find you a group that meets near you, on a night that works.',
  ],
  'Dr. Miriam Castellanos': [
    'Miriam earned her doctorate in New Testament and taught at a seminary for ten years. She came to Riverbend six years ago because she wanted to teach the Bible to a church she could know by name.',
    'Her sermons stay close to the text and usually end with a question to carry into the week. She and her husband, Paulo, walk the river trail most mornings.',
  ],
  'Pastor Eli Brandt': [
    'Eli was a hospice chaplain before he joined Riverbend. He writes the group guide that goes with each Sunday’s sermon.',
    'He leads the fall retreat and the church’s practices of prayer, rest and fasting. He meets one-on-one with anyone who asks.',
  ],
  'Joy Achebe': [
    'Joy moved to Alder Falls from Lagos as a teenager. She started Mill Race Meals in the church kitchen with two slow cookers and a sign-up sheet.',
    'Today the ministry serves a hot meal every Thursday. Joy also hosts the first-Sunday soup lunch, where nobody eats alone.',
  ],
  'Pastor Nathan Brooks': [
    'Nathan came to faith at nineteen, in a church that met in a storefront. He and Simone moved to Eastfield in 2016 to lead Daybreak.',
    'He preaches most Sundays and leads the 6:00 AM prayer hour on Wednesdays. He believes nobody is too far gone for a fresh start, because he was not.',
  ],
  'Pastor Simone Brooks': [
    'Simone trained as a counselor and worked with families for twelve years. She teaches once a month and leads the care team.',
    'Every prayer request that comes in is read and followed up within the week, and Simone makes sure of it. She and Nathan have two teenagers.',
  ],
  'Lucia Herrera': [
    'Lucia visited Daybreak with a coworker and joined a group the same month. Three years later she joined the staff.',
    'She leads the Next Steps class and remembers what it felt like to be new. Her goal is simple: a group, a team and a friend in your first month.',
  ],
  'Dr. Marcus Whitfield': [
    'Marcus grew up in Brightwater, the son of a schoolteacher and a pastor’s daughter. He earned his doctorate in ministry and came home to start Renew City with his mother, Camille.',
    'He teaches at all three campuses and writes the weekly study guide. He and his wife, Danielle, have two sons.',
  ],
  'Pastor Camille Whitfield': [
    'Camille taught in Brightwater’s public schools for thirty years and led Bible studies in her home for most of them. She helped found Renew City after she retired.',
    'She leads HER Circle and the care ministry, and she preaches several weekends a year. Many people in the church call her Mother Whitfield.',
  ],
  'Pastor Elena Ruiz': [
    'Elena joined Renew City as an outreach volunteer and went on to lead Renew the Block. She launched the Linden Park campus in 2022.',
    'She grew up in Linden Park and knows its streets and its families. Her campus serves a neighborhood meal on the last Saturday of every month.',
  ],
  'Pastor Malik Jensen': [
    'Malik was a barista with a Bible study on Tuesday nights. In 2021 that study became Overflow Church, and it met in the same coffee shop for its first year.',
    'He preaches most Sundays and still pulls shots at the coffee bar before the first service. He and Tori have a daughter, Zoe.',
  ],
  'Pastor Tori Jensen': [
    'Tori studied music and film and worked as a video editor before Overflow began. She leads the worship team and the creative team.',
    'She writes many of the songs the church sings and trains every volunteer on the cameras and the sound board.',
  ],
  'Daniela Cruz': [
    'Daniela came to Overflow in its first month and started the first small group in her apartment. She joined the staff in 2023.',
    'She leads groups, the Pour Out serve teams and the 6 PM service, which she planned for people who work on Sunday mornings.',
  ],
  'Pastor Bianca Reyes': [
    'Bianca was a high school English teacher before she became a pastor, and she still preaches with a whiteboard marker in her hand. She and Mateo started Bloom City nine years ago.',
    'She believes church should be a place where you can laugh and bring your questions. They have four kids and one very large dog.',
  ],
  'Pastor Mateo Reyes': [
    'Mateo ran a landscaping business for ten years. He now leads the staff, the budget and the building.',
    'He is at the door most Sundays, and he restocks the donut wall himself. He leads the men’s breakfast on the second Saturday of each month.',
  ],
  'Hannah Osei': [
    'Hannah grew up at Bloom City and served in Seedlings as a teenager. She studied child development and came back to lead Next Gen.',
    'She leads sixty volunteers across Seedlings and Wildflower Youth and plans the summer camp each July.',
  ],
  'Pastor Isaiah Cole': [
    'Isaiah played bass in bar bands before he came to faith at twenty-six. He started Anthem with a handful of musicians in a rented foundry.',
    'He preaches short on purpose, so there is room to sing and to pray. He and his wife, Mara, have two daughters.',
  ],
  'Ruth Navarro': [
    'Ruth is a songwriter and producer. She has led the Anthem Collective since the church began and produced all three of its albums.',
    'She auditions and trains every musician and singer, and she writes songs the whole room can sing.',
  ],
  'Pastor Ben Adeyemi': [
    'Ben taught music history before he joined the staff. He leads groups and the baptism class.',
    'He loves the old hymns and will happily explain where each one came from. He baptized forty-one people last year.',
  ],
  'Pastor Sofia Mendes': [
    'Sofia grew up six blocks from the church, the daughter of Brazilian immigrants. She studied theology, worked as a community organizer and came home to lead Mosaic City.',
    'She preaches in English and Portuguese, sometimes in the same sentence. She and her husband, Rafael, have three children.',
  ],
  'Pastor James Lin': [
    'James was an engineer for fifteen years before he went to seminary. He oversees small groups and teaches the Tuesday-night Bible class.',
    'The class has moved rooms three times because it keeps growing. He answers every question he is sent, usually within a day.',
  ],
  'Andre Baptiste': [
    'Andre grew up singing in his grandmother’s Haitian church. He leads worship at Mosaic City in several languages.',
    'He also leads the creative team that makes the videos and graphics for the church. He teaches a free music class for neighborhood kids on Saturdays.',
  ],
}
