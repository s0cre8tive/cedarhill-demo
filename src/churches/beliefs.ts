/**
 * The "Our pastors and what we believe" page (/beliefs).
 *
 * SAMPLE_BELIEFS is the sample statement every sample church shows. It is sample wording: a church replaces it
 * with its own. PASTOR_STORIES holds the longer bios, by sample church, in the order of that church's pastors.
 * Until the back office can hold a church's own statement and longer bios, a church made in setup has no /beliefs page.
 */
import type { ChurchSlug } from './churches'

export type Belief = { title: string; text: string; refs: string[] }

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

export const PASTOR_STORIES: Partial<Record<ChurchSlug, string[][]>> = {
  lantern: [
    [
      'Tom grew up two towns over and first walked into Lantern Street as a seminary intern. He came back nine years ago as senior pastor and has preached through most of the New Testament since.',
      'Before ministry he taught high school history for six years, which is why his sermons come with dates. He and his wife, Ellen, have two grown daughters. On Saturdays you will find him in the chapel garden, which supplies the Harbor Table every week.',
    ],
    [
      'Grace joined the staff in 2019 after a decade as a hospital chaplain. She leads pastoral care, visits members who cannot get to church and trains the volunteers who do the same.',
      'She leads the Wednesday evening prayer service and teaches the membership class each spring and fall. Grace is the person to call when life gets hard. She will come.',
    ],
    [
      'Naomi has directed the choir for twelve years. She trained as a concert organist and still gives a recital in the chapel each Advent.',
      'She started the children’s choir in 2021 and believes anyone can learn to sing. Rehearsals are Thursdays at 7:00, and new voices are always welcome.',
    ],
  ],
  summit: [
    [
      'Andre and his wife, Monique, moved to Ridgemont in 2014 to lead a church of ninety people. Today Summit City gathers in three services, and he still stands at the door after each one.',
      'He writes the church’s yearly reading plan and coaches his son’s basketball team. His favorite sermons are the ones that end with a next step you can take by Friday.',
    ],
    [
      'Lena spent twelve years in hospital administration before joining the staff in 2018. She leads the team behind three services, forty groups and every volunteer schedule.',
      'If something at Summit City runs on time, Lena built the system. She also teaches the Next Steps class on the first Sunday of each month.',
    ],
    [
      'Chris came to Summit City as a college student and never left. Since 2019 he has trained every group leader himself.',
      'He believes nobody should do faith alone, and he will find you a group that meets near you, on a night that works.',
    ],
  ],
}
