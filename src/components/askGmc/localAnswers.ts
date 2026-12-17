import { calm, faq, people, partners, vision } from '@/content/home'
import { investPage } from '@/content/investPage'

/*
 * "Ask the City" without an AI model (user, 17 Dec 2026: a demo, but accurate). Every answer below is written from the
 * site's own content (docs/chatbot/knowledge-base.md and src/content), and the Act, sector, board and district answers
 * are built straight from that content, so they can't drift from what the pages say. A question is matched to the
 * topic whose keywords it hits hardest; when nothing matches well, the bot says so and points to the right contact.
 * shortcut: keyword matching, not understanding; rephrased or compound questions can miss. Swap for the Claude server
 * (chatbot-worker/) when there is an API key.
 */

type Topic = { keys: string[]; answer: string }

const CONTACTS =
  'For investment, email invest@gmc.bt. For visas and passes, use https://immigration.gmc.bt. For financial services licensing, email gfso@gmc.bt. Everything else is on https://gmc.bt'

const FALLBACK = `I don't have that in my information yet, and I'd rather not guess. ${CONTACTS}`

const ip = investPage
const steps = ip.licensing.steps

const TOPICS: Topic[] = [
  {
    keys: ['hello', 'hi', 'hey', 'namaste', 'kuzuzangpo', 'good morning', 'good afternoon', 'good evening'],
    answer:
      'Kuzuzangpo! I can tell you about Gelephu Mindfulness City: what it is, how to invest, visas and passes, financial licensing, its laws, sectors and masterplan. What would you like to know?',
  },
  {
    keys: ['thank', 'thanks', 'great', 'helpful'],
    answer: 'You’re welcome. Ask me anything else about Gelephu Mindfulness City.',
  },
  {
    keys: ['who are you', 'what are you', 'are you a bot', 'are you human', 'what can you do', 'help'],
    answer:
      'I’m Ask the City, a guide to Gelephu Mindfulness City built from its public information. I can answer questions about GMC, investing, visas and passes, financial licensing, its laws, sectors, masterplan and events. I give general information, not legal or financial advice.',
  },
  {
    keys: ['what is gmc', 'what is gelephu', 'about gmc', 'mindfulness city', 'overview', 'mindful prosperity', 'purpose'],
    answer: faq.items[0]!.a,
  },
  {
    keys: ['vision', 'his majesty', 'the king', 'king', 'founder', 'speech', 'address', 'quote', 'national day'],
    answer: `GMC is His Majesty King Jigme Khesar Namgyel Wangchuck’s vision, announced on National Day, 17 December 2023. In His Majesty’s words: “${vision.quote}” (${vision.attribution}).`,
  },
  {
    keys: ['where is gmc', 'where is gelephu', 'where is the city', 'location', 'located', 'map', 'bordering', 'assam', 'india', 'size', 'area', 'how big', 'km', 'acres', 'royal manas', 'phibsoo'],
    answer:
      'GMC covers 4,046 km², about 1 million acres or 10% of Bhutan, on the southern plains bordering Assam (India), between Royal Manas National Park and Phibsoo Wildlife Sanctuary. 35 rivers and streams braid its plains.',
  },
  {
    keys: ['established', 'founded', 'when', 'announced', 'royal charter', 'charter', 'history', 'start'],
    answer: faq.items[1]!.a,
  },
  {
    keys: ['one country two systems', 'two systems', 'sar', 'special administrative region', 'different', 'autonomous', 'jurisdiction', 'independent'],
    answer: faq.items[4]!.a,
  },
  {
    keys: ['who runs', 'who leads', 'authority', 'gmca', 'governance', 'government', 'board', 'leadership', 'management', 'ceo', 'chief executive', 'directors'],
    answer: `${faq.items[2]!.a} The Co-CEOs are ${people.members
      .filter((m) => m.group === 'executive')
      .map((m) => m.name)
      .join(' and ')}. The other board members are ${people.members
      .filter((m) => m.group === 'board')
      .map((m) => m.name)
      .join(', ')}.`,
  },
  {
    keys: ['how do i invest', 'how to invest', 'invest in gmc', 'invest', 'investor', 'investment', 'business', 'proposal', 'opportunity', 'opportunities', 'start a company', 'set up', 'edg', 'economic development'],
    answer: `${ip.support.body} Send investment proposals to invest@gmc.bt. To register a company, use the Corporate Registry at https://corp.registry.gmc.bt/`,
  },
  {
    keys: ['contact', 'email', 'phone', 'call', 'reach', 'talk to', 'speak to', 'office'],
    answer: `${CONTACTS}. To register a company: https://corp.registry.gmc.bt/`,
  },
  {
    keys: ['land', 'lease', 'own land', 'ownership', 'property', 'plot', 'real estate', 'buy land'],
    answer:
      'Through its one-stop shop, the Economic Development Group helps investors with land plot identification and flexible long-term lease guidance (invest@gmc.bt). The rules on who can own land aren’t in my information, so I won’t guess: please ask invest@gmc.bt.',
  },
  {
    keys: ['why invest', 'why gmc', 'advantage', 'benefit', 'incentive', 'incentives', 'attractive'],
    answer: `${ip.lead} GMC runs on 100% renewable hydropower and solar, uses Singapore Common Law for business and ADGM rules for financial services, and has 17 laws in force. The Income Tax Act 2025 includes qualifying tax holidays and investment incentives. Proposals go to invest@gmc.bt.`,
  },
  {
    keys: ['register', 'registration', 'incorporate', 'incorporation', 'company', 'companies', 'gcro', 'registry', 'partnership', 'business name'],
    answer:
      'Companies are registered through the Gelephu Corporate Registration Office (GCRO), online at https://corp.registry.gmc.bt/ under the Companies Act 2025. GMC also has laws for business names, limited liability partnerships, limited partnerships (for funds) and general partnerships; ask me about any of them.',
  },
  {
    keys: ['gfso', 'licence', 'license', 'licensing', 'financial services', 'fsl', 'bank', 'fintech', 'regulated', 'regulator', 'steps', 'ipa', 'in-principle'],
    answer: `Financial services are licensed by the Gelephu Financial Services Office (GFSO), covering 27 regulated activities. The 7 steps: ${steps
      .map((s, i) => `${i + 1}. ${s.title}`)
      .join('; ')}. In-Principle Approval typically comes 6–8 months from submission. Start by emailing gfso@gmc.bt, or see https://gmc.bt/GFSO`,
  },
  {
    keys: ['how long', 'timeline', 'time', 'months', 'duration'],
    answer: `For a financial services licence, In-Principle Approval typically comes 6–8 months from submission (${steps[4]!.text}) Other timelines aren’t in my information: ${CONTACTS}`,
  },
  {
    keys: ['fee', 'fees', 'cost', 'price', 'how much', 'charge'],
    answer: `Fee amounts aren’t in my information, so I won’t guess. For financial services licences the application fee is non-refundable; GFSO will tell you the amount at gfso@gmc.bt. For other costs: ${CONTACTS}`,
  },
  {
    keys: ['visa', 'visas', 'immigration', 'immigrate', 'work pass', 'employment pass', 'special pass', 'dependent pass', 'permit', 'e-permit', 'passport', 'entry', 'enter', 'travel', 'move to', 'relocate', 'border', 'vehicle', 'car', 'drive', 'cross'],
    answer:
      'Visas and passes are handled online by the GMC Immigration System at https://immigration.gmc.bt: e-Visas, Employment Passes, Special Passes, Indian e-Permits and vehicle border registration. Work passes (Employment, Special and Dependent Passes) come under the Employment of Foreign Workforce Act 2025. The GMC Immigration Terminal has automated e-gates. For eligibility, fees and processing times, see https://immigration.gmc.bt',
  },
  {
    keys: ['tax', 'taxes', 'income tax', 'corporate tax', 'tax holiday', 'vat', 'duty', 'duties', 'customs'],
    answer:
      'GMC has its own simplified, globally competitive corporate and personal income tax regime, with qualifying tax holidays and investment incentives (Income Tax Act 2025, in effect through its 2026 Commencement Notification). Customs and duties come under the Customs Act 2025. Rates aren’t in my information: see the Act at https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/m8dnnilt56dvutk82dsc9rfs.pdf and the article “GMC Tax Regime for Companies and Residents — At a Glance” on https://gmc.bt',
  },
  {
    keys: ['law', 'laws', 'legal', 'legislation', 'acts', 'act', 'common law', 'singapore', 'adgm', 'court', 'judiciary', 'arbitration', 'regulation', 'rules'],
    answer: `${ip.legislation.body} There are 17 Acts in force: ${ip.legislation.acts.map((a) => a.name).join('; ')}. Ask me about any one for what it covers and its official PDF.`,
  },
  {
    keys: ['bitcoin', 'crypto', 'cryptocurrency', 'pledge', 'mining', 'digital asset', 'virtual asset'],
    answer:
      'Bhutan converts surplus clean hydroelectric energy into a long-term national asset through responsible Bitcoin mining. Under GMC’s Bitcoin Pledge (https://gmc.bt/pledge), these reserves are dedicated to long-term national development, youth employment and financial resilience. I can’t give investment advice on crypto.',
  },
  {
    keys: ['ter', 'ter token', 'token', 'gold', 'dk bank'],
    answer:
      'The TER token represents 0.01 gram of .9999 fine gold per token, backed by physical gold held in the custody of DK Bank. I can’t give investment advice on it; see https://gmc.bt',
  },
  {
    keys: ['sector', 'sectors', 'industry', 'industries', 'what can i invest in', 'priority'],
    answer: `GMC’s eight Mindful Prosperity sectors are ${ip.sectors.items.map((s) => s.name).join(', ')}. Ask me about any of them.`,
  },
  {
    keys: ['masterplan', 'master plan', 'plan', 'district', 'districts', 'zones', 'layout', 'urban'],
    answer: `${calm.masterplan.card.text} Its six districts, north to south, are ${calm.districts.stops.join(', ')}.`,
  },
  {
    keys: ['airport', 'flight', 'fly', 'aviation', 'changi', 'logistics', 'rail', 'highway', 'gateway terminal'],
    answer: `${ip.sectors.items[6]!.text} The airport is at the city’s southern gateway.`,
  },
  {
    keys: ['project 108', '108', 'chorten', 'chortens', 'stupa', 'kasho', 'temple', 'temples', 'spiritual', 'buddhist', 'meditation', 'monastery'],
    answer: `${ip.sectors.items[0]!.text} The 108 Jangchub Chortens were raised by Zhabtog and Pelsung volunteers on the Mau Chhu river banks in a single day.`,
  },
  {
    keys: ['volunteer', 'volunteering', 'zhabtog', 'pelsung', 'participate', 'consultation', 'take part', 'get involved', 'community'],
    answer:
      'You can take part through open public consultations, Zhabtog volunteering (the people’s project) and Project 108. Upcoming: a public consultation and Pelsung town hall on river edges and access, 26 February 2027, Gelephu Town Hall. More on https://gmc.bt',
  },
  {
    keys: ['visit', 'visitor', 'tourism', 'tourist', 'trip', 'hotel', 'see', 'things to do', 'experience centre', 'trail'],
    answer:
      'Visitors can see the Experience Centre, the 14 Royal Kasho sacred sites, the river trails and the murals. Tourism in GMC focuses on mindful, regenerative hospitality, eco-tourism, cultural festivals and the revitalised Old Town. Visas are at https://immigration.gmc.bt',
  },
  {
    keys: ['live', 'living', 'housing', 'home', 'school', 'schools', 'education', 'health', 'hospital', 'resident'],
    answer:
      'Housing, schools and health care are coming as the first quarters open. Education: The Hathisar School’s Bhutan Baccalaureate campus in GMC is due to open in 2028, and GMCA signed an MoU with The Hathisar School to develop a new primary school. Health: Sowa Rigpa traditional medicine and modern clinical care in one ecosystem.',
  },
  {
    keys: ['job', 'jobs', 'work', 'career', 'careers', 'hiring', 'employment', 'vacancy', 'vacancies'],
    answer:
      'There are roles at the Authority and across the companies building the city, through GMC dot.OFFER. Foreign workers need a work pass from https://immigration.gmc.bt, under the Employment of Foreign Workforce Act 2025. Employment terms come under the Employment Act 2025.',
  },
  {
    keys: ['energy', 'green', 'renewable', 'hydropower', 'solar', 'battery', 'data centre', 'data center', 'climate'],
    answer: ip.sectors.items[4]!.text,
  },
  {
    keys: ['news', 'latest', 'update', 'updates', 'recent', 'progress'],
    answer: `Latest from GMC: ${ip.news.items.map((n) => `${n.date}: ${n.title}`).join('. ')}.`,
  },
  {
    keys: ['event', 'events', 'upcoming', 'forum', 'calendar', 'when is', 'conference'],
    answer: `Coming up: ${ip.calendar.events.map((e) => `${e.title} (${e.when})`).join('; ')}.`,
  },
  {
    keys: ['partner', 'partners', 'architect', 'designed by', 'big', 'arup', 'som', 'bensley'],
    answer: `GMC’s partners include ${partners.logos.map((l) => l.name).join(', ')}.`,
  },
  {
    keys: ['diamond strategy', 'diamond'],
    answer: `I don’t have the Diamond Strategy in my information yet. ${CONTACTS}`,
  },
]

// Built from the content itself: each Act, sector, board member and district gets its own answer.
const EXTRA: Record<string, string[]> = {
  'Limited Liability Partnerships Act 2026': ['llp act', 'llp', 'llps'],
  'Limited Partnerships Act 2026': ['fund', 'funds', 'venture capital', 'private equity'],
  'Employment of Foreign Workforce Act 2025': ['foreign workers', 'foreign workforce'],
  'Health & Wellness': ['sowa rigpa', 'medicine', 'wellness', 'hot spring', 'hot springs', 'healing'],
  'Agri-Tech & Forestry': ['agriculture', 'farming', 'forestry', 'organic'],
  'Finance & Digital Assets': ['finance', 'financial centre', 'central bank'],
  'Tourism & Hospitality': ['hospitality'],
  'Education & Knowledge': ['university', 'universities', 'hathisar', 'baccalaureate'],
}
for (const a of ip.legislation.acts) {
  const short = a.name.replace(/ \d{4}$/, '').replace(/ \(.*\)$/, '')
  TOPICS.push({
    keys: [a.name.toLowerCase(), short.toLowerCase(), a.no.toLowerCase(), ...(EXTRA[a.name] ?? [])],
    answer: `${a.name} (${a.no}, ${a.category}): ${a.text} Official PDF: ${a.pdf}`,
  })
}
for (const s of ip.sectors.items) {
  TOPICS.push({
    keys: [s.name.toLowerCase(), ...s.name.toLowerCase().split(' & '), ...(EXTRA[s.name] ?? [])],
    answer: `${s.name}: ${s.text} Key figure: ${s.value} ${s.unit} (${s.note}).`,
  })
}
for (const m of people.members) {
  const parts = m.name.replace(/^Dasho /, '').toLowerCase().split(' ')
  const last = parts.at(-1)!
  const nick = m.name.match(/'(.+)'/)?.[1]?.toLowerCase()
  TOPICS.push({
    // full name, "first last", "nickname last" (Joi Ito) and the surname alone
    keys: [
      m.name.toLowerCase(),
      `${parts[0]} ${last}`,
      ...(nick ? [`${nick} ${last}`] : []),
      last,
      ...(m.role.includes('Gelephu Investment and Development Corporation')
        ? ['gidc', 'gelephu investment and development corporation']
        : []),
    ],
    answer: `${m.name}: ${m.role}. ${m.bio}`,
  })
}
calm.districts.stops.forEach((name, i) => {
  TOPICS.push({
    // the full name, and each half of it that is at least two words ("north foothills", "spiritual quarter")
    keys: [name.toLowerCase(), ...name.toLowerCase().split(' & ').filter((h) => h.includes(' '))],
    answer: `${name} (district ${i + 1} of 6, north to south): ${calm.districts.sectors[i]!.text}`,
  })
})
steps.forEach((s, i) => {
  TOPICS.push({
    keys: [`step ${i + 1}`, s.title.toLowerCase()],
    answer: `GFSO licensing, step ${i + 1} of 7, ${s.title}: ${s.text}`,
  })
})

const norm = (t: string) =>
  ` ${t
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'&+.\- ]+/g, ' ')
    .replace(/\s+/g, ' ')} `

/** The best answer for a question: the topic with the strongest keyword hits (longer phrases count more). */
export function answerLocally(question: string): string {
  const q = norm(question)
  let best: Topic | null = null
  let top = 0
  for (const t of TOPICS) {
    let score = 0
    for (const k of t.keys) {
      // a keyword counts at the start of a word, so "visa" also matches "visas"
      if (q.includes(` ${k}`)) score += k.split(' ').length ** 2 + k.length / 20
    }
    if (score > top) {
      top = score
      best = t
    }
  }
  return best && top >= 1 ? best.answer : FALLBACK
}
