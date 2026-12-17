/**
 * The investment detail page (/invest), GMC-B overlay (user, 17 Dec 2026). Every word and figure is taken from the
 * reference page https://gmc-web-sigma.vercel.app/invest (read 17 Dec 2026), set in the calm version's design system.
 * Pictures are our own client renders (/images/gmc), not the reference's.
 * The reference's links to its own sub-pages (sectors, news, events, instruments) have no page on this site yet, so
 * those items are shown without links; the five tabs under the title jump to the matching part of this page.
 * Links to gmc.bt, the Corporate Registry, the GFSO and the official Act PDFs are kept as they are.
 */

const asOf = (date: string, source: string) => ({ date, source })

export const investPage = {
  breadcrumb: [{ label: 'Home', href: '/' }, { label: 'Invest' }],
  kicker: 'Invest · Gelephu Mindfulness City',
  script: 'Invest',
  title: 'Why GMC',
  lead: 'The case for building your business here: 100% green power, Common Law, gateway to South Asia.',
  tabs: [
    { label: 'Why GMC', href: '#why' },
    { label: 'Opportunities', href: '#sectors' },
    { label: 'Incentives & legal framework', href: '#legislation' },
    { label: 'Financial services', href: '#licensing' },
    { label: 'How to invest', href: '#support' },
  ],

  figures: [
    {
      value: '4,046',
      unit: 'km²',
      label: 'Special Administrative Region (1M acres · 10% of Bhutan)',
      ...asOf('23 Nov 2026', 'gmc.bt — About GMC & Official FAQ'),
    },
    {
      value: '35',
      unit: '',
      label: 'rivers and streams braiding the SAR plains',
      ...asOf('23 Nov 2026', 'BIG / Arup / Cistri Masterplan & gmc.bt'),
    },
    {
      value: '14',
      unit: 'sites',
      label: 'Royal Kasho sacred projects & 108 Jangchub Chortens',
      ...asOf('23 Nov 2026', 'gmc.bt/spiritual & 108.gmc.bt'),
    },
    {
      value: '17',
      unit: 'Acts',
      label: 'foundational & amendment laws in force under Common Law',
      ...asOf('23 Nov 2026', 'gmc.bt/legislation — GMCA Statutory Register'),
    },
  ],

  sectors: {
    script: 'Opportunities',
    title: 'The eight Mindful Prosperity sectors',
    items: [
      {
        name: 'Spiritual & Mindfulness',
        value: '14',
        unit: 'Kasho sites',
        note: 'formally endorsed sacred landmarks + 108 Jangchub Chortens',
        text: 'A global hub for Buddhist spiritual journeys and living Vajrayana heritage — anchored by 14 Royal Kasho sacred temples and retreats and the 11.7 km Project 108 corridor.',
        image: '/images/gmc/stupa.jpg',
        ...asOf('23 Nov 2026', 'gmc.bt/spiritual & 108.gmc.bt'),
      },
      {
        name: 'Health & Wellness',
        value: '2',
        unit: 'traditions',
        note: 'Eastern Sowa Rigpa healing & modern clinical medicine united',
        text: 'Traditional Bhutanese Sowa Rigpa medicine and advanced modern clinical care in one integrated ecosystem, built around the healing rivers and hot springs.',
        image: '/images/gmc/meditation-courtyard.jpg',
        ...asOf('23 Nov 2026', 'gmc.bt — Core Industries & Sectors'),
      },
      {
        name: 'Education & Knowledge',
        value: '2028',
        unit: 'opening',
        note: 'The Hathisar School Bhutan Baccalaureate campus in GMC',
        text: 'A northern foothills campus belt blending the holistic Bhutan Baccalaureate learning ecosystem with partner schools, universities, and applied research institutes.',
        image: '/images/gmc/school-atrium.jpg',
        ...asOf('03 Nov 2026', 'gmc.bt/news — GMCA & Hathisar School MoU'),
      },
      {
        name: 'Agri-Tech & Forestry',
        value: '1,000,000',
        unit: 'acres',
        note: 'fertile subtropical SAR territory & protected forest corridors',
        text: 'High-value organic agriculture, bio-resources, sustainable forestry, and cold-chain agro-processing situated between Royal Manas National Park and Phibsoo Wildlife Sanctuary.',
        image: '/images/gmc/rice-fields.jpg',
        ...asOf('23 Nov 2026', 'gmc.bt — Official FAQ'),
      },
      {
        name: 'Green Energy & Tech',
        value: '10',
        unit: 'GWh',
        note: 'Patel Greentech battery energy storage manufacturing plant',
        text: "100% renewable hydropower, solar, Bhutan's first 10 GWh battery energy storage system (BESS) manufacturing plant, and hydro-cooled high-performance computing data centers.",
        image: '/images/gmc/dam-pattern.jpg',
        ...asOf('03 Nov 2026', 'gmc.bt/news — First Battery Manufacturing Facility'),
      },
      {
        name: 'Finance & Digital Assets',
        value: '27',
        unit: 'regulated',
        note: 'financial & virtual-asset activities under GFSO & Gelephu Central Bank',
        text: 'Regulated by the Gelephu Financial Services Office (GFSO) and Gelephu Central Bank under adapted Singapore Common Law & ADGM rules, backed by the sovereign Bitcoin Pledge and gold-backed TER token.',
        image: '/images/gmc/campus-park.jpg',
        ...asOf('23 Nov 2026', 'gmc.bt/GFSO/faqs — Gelephu Financial Services Office'),
      },
      {
        name: 'Aviation & Logistics',
        value: '24/7',
        unit: 'gateway',
        note: 'Gelephu International Airport & automated biometric border terminal',
        text: 'Gelephu International Airport (engineered with Changi Airport Group, BIG, and Arup), regional rail and highway links to Assam, and automated biometric immigration gates.',
        image: '/images/gmc/airport-interior.jpg',
        ...asOf('23 Nov 2026', 'gmc.bt — Official FAQ & Airport Development'),
      },
      {
        name: 'Tourism & Hospitality',
        value: '35',
        unit: 'rivers',
        note: 'braiding eco-tourism trails between two royal wildlife sanctuaries',
        text: 'Mindful, regenerative hospitality, eco-tourism sanctuaries, cultural festivals, river trails, and revitalised Old Town showcase quarters.',
        image: '/images/gmc/hotel-street.jpg',
        ...asOf('23 Nov 2026', 'gmc.bt — Core Industries & Sectors'),
      },
    ],
  },

  support: {
    kicker: 'Economic Development Group (EDG) · One-stop shop',
    title: 'End-to-End Investor Support',
    body: 'The Economic Development Group leads strategy and investments that enhance GMC’s position as a hub for green industries, innovation, and global talent. GMC offers a single window covering land plot identification, flexible long-term lease guidance, company incorporation via GCRO, regulatory clearances, government coordination, and investor aftercare.',
    primary: { label: 'Send proposals: invest@gmc.bt', href: 'mailto:invest@gmc.bt' },
    secondary: { label: 'Corporate Registry', href: 'https://corp.registry.gmc.bt/' },
  },

  pledge: {
    kicker: 'Sovereign clean-energy asset & gold digital token',
    title: 'Our Bitcoin Pledge & TER Token',
    /** The reference's paragraph, with its link and its bold term marked. */
    body: [
      'Bhutan converts surplus clean hydroelectric energy into a long-term national asset through responsible Bitcoin mining. Under GMC’s ',
      { link: 'Bitcoin Pledge', href: 'https://gmc.bt/pledge' },
      ', these reserves are dedicated to long-term national development, youth employment, and financial resilience. Alongside it, the ',
      { strong: 'TER token' },
      ' represents 0.01 gram of .9999 Fine Gold per token, backed by physical gold held under the custody of DK Bank.',
    ] as (string | { link: string; href: string } | { strong: string })[],
  },

  licensing: {
    kicker: 'Gelephu Financial Services Office (GFSO) · GFICC · Gelephu Central Bank',
    title: '7-Step Financial Services Licensing (FSL) & 27 Regulated Activities',
    portal: { label: 'Open GFSO portal', href: 'https://gmc.bt/GFSO' },
    steps: [
      {
        title: 'Initial Contact',
        text: 'Contact the Gelephu Financial Services Office at gfso@gmc.bt to arrange an introductory regulatory meeting.',
      },
      {
        title: 'Initial Meeting',
        text: 'Present your proposed business model and GMC operational plan. Subject to review, GFSO invites you to submit formal Financial Services Licence (FSL) application form(s).',
      },
      {
        title: 'Application Fee',
        text: 'Submit your application dossier (Form, Business Plan, Compliance & AML Manuals, Shareholding Structure, Org Chart, and Key Personnel CVs) and settle the non-refundable application invoice.',
      },
      {
        title: 'Regulatory Review',
        text: 'GFSO reviews the dossier and conducts interviews with nominated key personnel and compliance officers.',
      },
      {
        title: 'In-Principle Approval (IPA)',
        text: 'Successful applicants receive an IPA (typically 6–8 months from submission) setting out pre-conditions required prior to commencing regulated activities.',
      },
      {
        title: 'Fulfil IPA Conditions',
        text: 'Incorporate your GMC entity via the Gelephu Corporate Registration Office (GCRO), open a GMC bank account, inject regulatory capital, secure office space, and onboard key personnel.',
      },
      {
        title: 'Financial Services Licence Issued',
        text: 'Upon verification of all IPA conditions, GFSO issues the formal Financial Services Licence (FSL) authorizing business commencement.',
      },
    ],
  },

  legislation: {
    script: 'Incentives & legal framework',
    title: 'Enacted GMC Legislation & Common Law Framework (2024–2026)',
    body: 'GMC has adopted Singapore Common Law principles for corporate, commercial, employment, and taxation matters and Abu Dhabi Global Market (ADGM) rules for financial services, backed by an independent judiciary and international arbitration.',
    download: 'Download official Act PDF',
    acts: [
      {
        no: 'Royal Charter No. 1 of 2024',
        category: 'Foundational',
        name: 'Royal Charter No. 1 of 2024',
        text: "Establishes the Gelephu Mindfulness City Special Administrative Region (SAR) under the 'One Country, Two Systems' framework with autonomous executive, legislative, and independent judicial powers.",
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/v31bfv46dgghd5z1nvv5oe9e.pdf',
      },
      {
        no: 'Law No. 1 of 2024',
        category: 'Foundational',
        name: 'Application of Laws Act 2024',
        text: 'Adopts and adapts Singapore Common Law principles for corporate, commercial, employment, taxation, and anti-corruption matters, alongside Abu Dhabi Global Market (ADGM) financial services regulations.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/dm91apsoyk5u6cy1r2v8s8wz.pdf',
      },
      {
        no: 'Law No. 1 of 2025',
        category: 'Corporate & Commercial',
        name: 'Companies Act 2025',
        text: "Governs company incorporation, corporate governance, directors' duties, and registry filings via the Gelephu Corporate Registration Office (GCRO).",
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/gyzocv4wug75ku75c6gyxmdq.pdf',
      },
      {
        no: 'Law No. 2 of 2025',
        category: 'Tax, Customs & Finance',
        name: 'Customs Act 2025',
        text: 'Establishes customs procedures, cross-border transit facilitation, and duty frameworks for goods entering and exiting the Gelephu SAR.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/gzh3gi7xiewm90x0mdthwo7p.pdf',
      },
      {
        no: 'Law No. 3 of 2025',
        category: 'Employment & Immigration',
        name: 'Employment Act 2025',
        text: 'Sets modern common-law labour standards, employment contracts, workplace protections, and employer-employee rights across GMC.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/io9o272vwyo4gaelo4mykoxq.pdf',
      },
      {
        no: 'Law No. 4 of 2025',
        category: 'Employment & Immigration',
        name: 'Employment of Foreign Workforce Act 2025',
        text: 'Governs work authorizations, Employment Passes (EP), Special Passes (SP), and Dependent Passes (DP) administered through the GMC Immigration System (immigration.gmc.bt).',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/jsgr3bgwj08meocxl3ab0jtt.pdf',
      },
      {
        no: 'Law No. 5 of 2025',
        category: 'Tax, Customs & Finance',
        name: 'Financial Services Act 2025',
        text: 'Empowers the Gelephu Financial Services Office (GFSO) and Gelephu Financial Intelligence and Compliance Centre (GFICC) to license and supervise 27 traditional finance, fintech, and virtual-asset activities.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/kti5wr0a31x696faf4u9kq5s.pdf',
      },
      {
        no: 'Law No. 6 of 2025',
        category: 'Tax, Customs & Finance',
        name: 'Income Tax Act 2025',
        text: "Establishes GMC's simplified, globally competitive corporate and personal income tax regime, including qualifying tax holidays and investment incentives.",
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/m8dnnilt56dvutk82dsc9rfs.pdf',
      },
      {
        no: 'Statutory Notification 2026',
        category: 'Tax, Customs & Finance',
        name: 'Income Tax Act 2025 (Commencement) Notification 2026',
        text: 'Brings into operational effect the tax provisions, filing schedules, and corporate/resident assessment rules of the Income Tax Act 2025.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/sub-items/vwlxf32fqiniteyc2o1m1mbg-1790855117739.pdf',
      },
      {
        no: 'Law No. 1 of 2026',
        category: 'Corporate & Commercial',
        name: 'Business Names Registration Act 2026',
        text: 'Regulates the registration and protection of trading and business names operating within Gelephu Mindfulness City.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/ff6qho5sstlxip549gkrvabx.pdf',
      },
      {
        no: 'Law No. 2 of 2026',
        category: 'Corporate & Commercial',
        name: 'Limited Liability Partnerships Act 2026',
        text: 'Provides for the formation and governance of Limited Liability Partnerships (LLPs) combining corporate limited liability with partnership flexibility.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/pqz64hdf69sas5jh9juir41z.pdf',
      },
      {
        no: 'Law No. 3 of 2026',
        category: 'Corporate & Commercial',
        name: 'Limited Partnerships Act 2026',
        text: 'Establishes the legal vehicle for investment funds, venture capital, and private equity structures using general and limited partner arrangements.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/twq2hzkz2wbr1azsofmpj13g.pdf',
      },
      {
        no: 'Law No. 4 of 2026',
        category: 'Corporate & Commercial',
        name: 'Partnership Act 2026',
        text: 'Codifies the rights, fiduciary duties, and commercial obligations of general partnerships conducting business in the SAR.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/u1v2pwtpqxia31knvi7edstv.pdf',
      },
      {
        no: 'Law No. 5 of 2026',
        category: 'Corporate & Commercial',
        name: 'Sale of Goods Act 2026',
        text: 'Governs commercial contracts for the sale of goods, implied warranties, transfer of title, and remedies in cross-border and domestic trade.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/x46qvutvhw2dqbxegu9gspcs.pdf',
      },
      {
        no: 'Law No. 6 of 2026',
        category: 'Corporate & Commercial',
        name: 'Unfair Contract Terms Act 2026',
        text: 'Limits the extent to which civil liability for breach of contract or negligence can be avoided by unreasonable exclusion clauses.',
        pdf: 'https://gmc-image-storage.s3.ap-southeast-1.amazonaws.com/legislatioin/zw1ntb2i9nibq9wypuaayk5s.pdf',
      },
      {
        no: 'Law No. 7 of 2025',
        category: 'Amendment',
        name: 'Application of Laws (Amendment) Act 2025',
        text: 'First statutory amendment refining schedules and applied common-law instruments under the Application of Laws Act 2024.',
        pdf: 'https://gmc.bt/pdfs/GMC_Application_of_Laws_(Amendment)_Act_2025_(No._7_of_2025).pdf',
      },
      {
        no: 'Law No. 7 of 2026',
        category: 'Amendment',
        name: 'Application of Laws (Amendment) Act 2026',
        text: 'Second statutory amendment updating applied commercial and partnership schedules for 2026 enactments.',
        pdf: 'https://gmc.bt/pdfs/GMC_Application_of_Laws_(Amendment)_Act_2026_(No._7_of_2026).pdf',
      },
    ],
  },

  news: {
    script: 'Latest',
    title: 'Dispatches from Gelephu',
    items: [
      { date: '03 Nov 2026', title: 'His Majesty The King empowers Gelephu Central Bank, new milestone for GMC’s financial future' },
      { date: '03 Nov 2026', title: 'GMC to Welcome Bhutan’s First Battery Manufacturing and Assembly Facility' },
      { date: '03 Nov 2026', title: 'GMCA and The Hathisar School sign MoU to develop a new primary school in GMC' },
      { date: '22 Oct 2026', title: 'GMC Immigration Terminal opens with automated e-gates and online portal at immigration.gmc.bt' },
      { date: '14 Oct 2026', title: 'GMC Tax Regime for Companies and Residents — At a Glance' },
    ],
  },

  calendar: {
    script: 'Coming up',
    title: 'Upcoming calendar & GMCA framework',
    events: [
      { when: '21 January 2027 · Experience Centre, Gelephu', title: 'GMC Tourism & Hospitality Investment Opportunity Forum' },
      { when: '8 February 2027 · Gelephu Old Town Square', title: 'Mindfulness in Colour: Old Town trail walk with the artists' },
      { when: '26 February 2027 · Gelephu Town Hall', title: 'Public consultation & Pelsung town hall: river edges and access' },
    ],
    instruments: [
      { when: 'GMCA instrument · Updated 23 Nov 2026', title: 'Royal Charter No. 1 of 2024 & Application of Laws Act 2024' },
      { when: 'GMCA instrument · Updated 14 Nov 2026', title: 'Companies Act 2025 & Corporate Registration (GCRO)' },
      { when: 'GMCA instrument · Updated 20 Nov 2026', title: 'Employment of Foreign Workforce Act 2025 & GMC Immigration' },
    ],
  },
}
