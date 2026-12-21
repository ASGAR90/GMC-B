/**
 * Home page copy and media. PLACEHOLDER content, laid out to match the reference recording;
 * swap the words and media here without touching the components.
 */

export const intro = {
  /** Shown under the counter: "LOADING <script>the</script> EXPERIENCE". */
  loading: { before: 'Loading', script: 'The', after: 'Experience' },
  fact: {
    label: 'Did you know',
    // gmc.bt, checked 23 Nov 2026
    lines: ['GMC lies between Royal Manas National Park', 'and Phibsoo Wildlife Sanctuary.'],
  },
}

/** The calm version's preloader (the user's artifact "GMC preloader, counter", 21 Dec 2026): what passes through its
 *  window while it counts. */
export const calmIntro = {
  pictures: [
    { label: 'The rivers', src: '/images/calm/preload/valley.webp' },
    { label: 'The wild', src: '/images/calm/preload/elephants.webp' },
    { label: 'The chortens', src: '/images/calm/preload/chorten.webp' },
    { label: 'The people', src: '/images/calm/preload/zhabtog.webp' },
    { label: 'Gelephu', src: '/images/calm/preload/hills.webp' },
  ],
  foot: 'Gelephu Mindfulness City',
}

/** The film preloader (the user's reference recording, 21 Dec 2026): the words that rise first, letter by letter. */
export const calmIntroFilm = {
  /** One for each corner, in order: top left, top right, bottom left, bottom right. */
  words: ['The rivers', 'the chortens', 'the people', 'the city'],
}

export const header = {
  /** GMC logo in the middle of the header. White version over the hero; colour version is /images/gmc-logo-color.png. */
  logo: '/images/gmc-logo-white.png',
  /** Shown instead when the header sits over the cream welcome page. */
  logoOnLight: '/images/gmc-logo-color.png',
  logoLabel: 'Gelephu Mindfulness City',
  /** Left side of the header: the Authority's name as a wordmark, then Search. */
  brand: { label: 'GMCA', title: 'Gelephu Mindfulness City Authority', href: '#about-gmca' },
  navLeft: [{ label: 'Search', icon: 'search' as const, href: '#search' }],
  /** The slim row above the header (the Authority's links and the language switch): hidden for now. */
  topRow: false,
  nav: [
    { label: 'Industries', icon: 'outline' as const, href: '#industries' },
    { label: '3D Map', icon: 'map' as const, href: '#map' },
  ],
  menuLabel: 'Menu',
  /**
   * The top row (wide screens, over the hero): the Authority on the left, its institutional links and the
   * language switch on the right. Links are PLACEHOLDER anchors until those pages exist, except
   * Leadership, which goes to the People section.
   */
  authority: { short: 'GMCA', full: 'Gelephu Mindfulness City Authority' },
  utility: [
    { label: 'About GMCA', href: '#about-gmca' },
    { label: 'Leadership', href: '#people' },
    { label: 'Offices', href: '#offices' },
    { label: 'Legislation', href: '#legislation' },
    { label: 'Notices', href: '#notices' },
    { label: 'Publications', href: '#publications' },
    { label: 'Immigration', href: '#immigration' },
    { label: 'Contact', href: '#contact' },
  ],
}

export const hero = {
  /** Heading, read as one line: "Welcome to the Gelephu Mindfulness City". */
  welcome: 'Welcome to the',
  title: 'Gelephu',
  subtitle: 'Mindfulness City',
  /** Under the title. Links are placeholders until the invest page and the full film exist. */
  actions: {
    primary: { label: 'Invest in GMC', href: '#invest' },
    secondary: { label: 'Take a tour', href: '#watch' },
  },
  scrollCue: 'Scroll to explore',
  sound: 'Video sound',
  /** The sound toggle, bottom left: a speaker and "Turn on" / "Turn off" in small caps. */
  soundTurnOn: 'Turn on',
  soundTurnOff: 'Turn off',
  unmute: 'Turn the video sound on',
  mute: 'Turn the video sound off',
  /**
   * Hero media. Put the file in /public and set it here, e.g. { type: 'video', src: '/video/hero.mp4', poster: '/images/hero.jpg' }.
   * null shows a neutral placeholder gradient.
   */
  media: { type: 'video', src: '/video/hero.mp4', poster: '/images/hero-video-poster.jpg' } as null | {
    type: 'video' | 'image'
    src: string
    poster?: string
  },
}

/* ── Below the hero (layout rebuilt from the second reference recording) ───────────────── */
/* PLACEHOLDER copy and images throughout; swap freely. */

/**
 * Calm version only (/calm): the nav, and the second section, after the user's reference recording
 * (15 Dec 2026). Facts from gmc.bt, checked 23 Nov 2026.
 */
export const calm = {
  /**
   * The hero's words (feedback by section, 02 Hero, 17 Dec 2026): "Welcome to" in the script, the H1 in Lora
   * capitals on exactly two lines (broken after "Bhutan"), and two buttons side by side.
   */
  hero: {
    lead: 'Welcome to',
    title: ['Gelephu, where Bhutan', 'weaves its future'],
    /** The words in the opening's burgundy card (17 Dec 2026). PLACEHOLDER copy, from the verified facts (CLAUDE.md). */
    card: 'A highly autonomous Special Administrative Region of Bhutan, on the southern plains between Royal Manas National Park and Phibsoo Wildlife Sanctuary.',
    actions: {
      primary: { label: 'Invest in GMC', href: '/invest' },
      secondary: { label: 'Explore the city', href: '#rivers' },
    },
  },
  nav: {
    brand: 'GMCA',
    /** Two small lines beside the wordmark. */
    tagline: ['Gelephu Mindfulness', 'City Authority'],
    /** Two lines beside the GMC logo, set like the GMCA tagline. */
    cityName: ['Gelephu', 'Mindfulness City'],
    /** Left of the nav (17 Dec 2026): GMCA and Invest, a thin divider between them. Invest is a PLACEHOLDER. */
    left: [
      { label: 'GMCA', href: '#gmca' },
      { label: 'Invest', href: '#invest' },
    ],
    /**
     * Not shown since 17 Dec 2026 (the right side is now one Menu button); kept for the menu panel.
     * Small list on the right; the first is marked as where you are. About GMC goes to Nature, Culture,
     * Compassion; Invest and Contact are PLACEHOLDERS until their sections exist. A fuller menu may come later.
     */
    links: [
      { label: 'Overview', href: '#top' },
      { label: '3D Map', href: '#map' },
      { label: 'About GMC', href: '#principles' },
      { label: 'Invest', href: '#invest' },
      { label: 'Contact', href: '#contact' },
      { label: 'GMCA', href: '#gmca' },
    ],
    menu: 'Menu',
  },
  /**
   * What GMC is meant for: the three principles of His Majesty's vision (gmc.bt; the brief's Vision chapter),
   * shown right under the King's Vision: a mark, the name and one line each (lines from the existing site).
   */
  pillars: {
    label: 'What GMC is meant for',
    items: [
      // 17 Dec 2026: copy from the feedback by section (06)
      {
        key: 'nature',
        name: 'Nature',
        line: 'The land is the first thread. The rivers were here first, and the city follows them.',
      },
      {
        key: 'culture',
        name: 'Culture',
        line: 'Heritage holds the pattern, built by Bhutanese hands in shapes Bhutan knows.',
      },
      {
        key: 'compassion',
        name: 'Compassion',
        line: 'People weave it together. Success is measured by how well they live.',
      },
    ],
  },
  /**
   * Act II opens: what GMC is right now (the user's storyline, 16 Dec 2026). Laid out after the user's
   * reference (a statement panel beside a picture with a card on it). It will scroll sideways later, with
   * content the user will send; the corner patterns are theirs to come. Facts: gmc.bt, checked 23 Nov 2026.
   */
  act2: {
    /**
     * The opening (feedback by section, 07, 17 Dec 2026): set like the hero, a Lora Italic line, a two-line caps
     * title, one short line, then a button to the first landmark. The faint backdrop words are gone.
     */
    lead: 'The city today',
    heading: ['Thread by thread,', 'a city rises'],
    /** The way past the long strip, at the end of the landmark tabs (user, 17 Dec 2026). */
    skip: { text: 'Skip', label: 'Skip to the next section' },
    line: 'Gelephu Mindfulness City, a Special Administrative Region in southern Bhutan, woven one project at a time.',
    cta: 'See every project',
    card: {
      left: ['17/12/2023', 'Announced on National\u00a0Day'],
      right: ['4,046 km\u00b2', 'About 10% of Bhutan'],
      script: 'Welcome to',
      title: 'Gelephu',
      foot: 'gmc.bt \u00b7 as of November 2026',
    },
    /** The same picture twice: blurred behind the card, sharp in its window (with the cream panel; see full). */
    background: '/images/gmc/district-aerial.jpg',
    /**
     * The opening without the cream panel (user, 21 Dec 2026): the city from the air over the whole screen, still and
     * sharp, the maroon card in the middle carrying the title. Its credit is still to come. `riverAt` is where the
     * river on the right leaves the picture's bottom edge (part of its width): the next section's river starts there.
     */
    full: {
      src: '/images/calm/city-aerial.webp',
      alt: 'Gelephu Mindfulness City from the air: the city among forest between two braided rivers, the mountains beyond.',
      aspect: 2000 / 1392,
      riverAt: 0.8225,
    },
    window: {
      src: '/images/gmc/district-aerial.jpg',
      alt: 'Aerial view of a new campus rising in Gelephu Mindfulness City.',
    },
    /**
     * The landmarks the strip scrolls through, from the user's "Render ↔ Reality" draft (17 Dec 2026). Only The
     * civic spine has its details in the draft (its dates and percentages are the draft's, source to confirm);
     * the other four show their name and a render until the user sends theirs: nothing is made up. Every render
     * is a PLACEHOLDER picked from our images. There are no site photos yet: each landmark's "today" pictures
     * (two, three or four; the panel lays them out to fill) are PLACEHOLDERS from our library too, picked at
     * random at the user's request (17 Dec 2026), to be replaced with dated site photos.
     */
    // Order from GMC (21 Dec 2026): the airport, then Project 108; the rest in any sequence.
    landmarks: [
      {
        id: 'airport',
        num: '01',
        name: 'International airport',
        full: 'International airport',
        mark: '/images/calm/dragon.svg',
        render: {
          src: '/images/gmc/airport-night.jpg',
          alt: 'A render of the airport at dusk below the mountains',
          credit: '',
        },
        // site photos from the user (16 Dec 2026): the cleared and levelled ground and the works; dates to come
        today: [
          { src: '/images/site/site-airfield.webp' },
          { src: '/images/site/site-plain.webp' },
          { src: '/images/site/site-works.webp' },
          { src: '/images/site/site-airfield-4.webp' },
        ],
      },
      {
        id: 'project-108',
        num: '02',
        name: 'Project 108',
        full: 'Project 108 — 108 Jangchub Chortens',
        mark: '/images/calm/compassion.svg',
        render: {
          src: '/images/gmc/stupa.jpg',
          alt: 'A render of a white stupa above the forest',
          credit: '',
        },
        // The user's photos (108.zip, 21 Dec 2026), shown as "Now" beside "Yesterday" instead of the concept; `at` keeps
        // the whole crew and the monks in their frames. Dates to come. (Before: p108-raising, -crew and -night.)
        today: [
          {
            src: '/images/site/p108-now-a.webp',
            alt: 'The volunteers in a row before a finished chorten, white with a golden spire',
            at: '36% 50%',
          },
          {
            src: '/images/site/p108-now-b.webp',
            alt: 'Two monks walking towards a finished chorten beside tall palms',
            at: '30% 50%',
          },
          {
            src: '/images/site/p108-now-c.webp',
            alt: 'Volunteers finishing the steps of a chorten, another one standing behind it',
          },
          {
            src: '/images/site/p108-now-d.webp',
            alt: 'Volunteers on a ladder at a chorten, seen through leaves',
          },
        ],
        yesterday: {
          src: '/images/site/p108-yesterday.webp',
          alt: 'Volunteers high on the open frame of a chorten, setting the first white shell under its golden spire',
          at: '50% 20%',
        },
      },
      {
        id: 'civic-spine',
        num: '03',
        name: 'The civic spine',
        status: 'Active construction',
        about:
          "The north–south public corridor that carries the city's timber civic buildings, Sowa Rigpa healthcare bridge, parks, and river walks across the central Gelephu fan.",
        mark: '/images/calm/nature.svg',
        // the user's render (16 Dec 2026), replacing BIG's park render; its credit is to come
        render: {
          src: '/images/gmc/civic-street-render.jpg',
          alt: 'A render of a tree-lined civic street with cafés, timber and stone buildings, a tram and a cable car',
          credit: '',
        },
        stage: '82% stage complete',
        // Gelephu town photos from the user (16 Dec 2026): the main road, a town street, the ChoeGo GMC building
        today: [
          {
            src: '/images/site/main-road.webp',
            date: '14 Jun 2026',
            pct: '15%',
            phase: 'Phase 01 · Baseline hydrological & drone survey',
          },
          {
            src: '/images/site/town-street.jpg',
            date: '21 Aug 2026',
            pct: '38%',
            phase: 'Phase 02 · Primary corridor & utility alignment',
          },
          {
            src: '/images/site/oldtown-street.webp',
            date: '09 Oct 2026',
            pct: '64%',
            phase: 'Phase 03 · Groundbreaking earthworks & volunteer mobilisation',
          },
          {
            src: '/images/site/choego-gmc.webp',
            date: '12 Dec 2026',
            pct: '82%',
            phase: 'Phase 04 · First gateway pavilion & civic threshold operational',
          },
        ],
        latest: 'New gateway pavilion and automated immigration terminal completed and operational.',
      },
      {
        id: 'maokhola',
        num: '04',
        name: 'Maokhola crossing',
        full: 'Maokhola crossing',
        mark: '/images/calm/culture.svg',
        render: {
          src: '/images/gmc/river-bridge.jpg',
          alt: 'A render of a timber bridge over the river',
          credit: '',
          // from its bottom edge, just past the white sky above the roof (user, 21 Dec 2026)
          zoom: 1.26,
        },
        // The user's two Mao Chu photos (Mao Chu.zip, 21 Dec 2026); dates to come. (Before: dam-pattern and market.)
        today: [
          {
            src: '/images/site/mao-chu-aerial.webp',
            alt: 'The Mao Chu from the air, winding past rice fields and a ridge lined with chortens',
            at: '50% 55%',
          },
          {
            src: '/images/site/mao-chu-sunset.webp',
            alt: 'The Mao Chu at sunset, a car crossing its low bridge, the hills behind',
            at: '50% 45%',
          },
        ],
      },
      {
        id: 'gateway-terminal',
        num: '05',
        name: 'Gelephu Gateway Terminal',
        full: 'Gelephu Gateway Terminal',
        mark: '/images/calm/compassion.svg',
        render: {
          src: '/images/gmc/airport-interior.jpg',
          alt: 'A render of the terminal hall under a woven timber roof',
          credit: '',
        },
        // The user's two photos of the site (Terminal.zip, 21 Dec 2026); dates to come. (Before: three renders.)
        today: [
          {
            src: '/images/site/terminal-now-a.webp',
            alt: 'The levelled ground of the site from the air, forest on the left and hills under cloud behind',
            at: '50% 50%',
          },
          {
            src: '/images/site/terminal-now-b.webp',
            alt: 'The same ground turned towards the hills, with green plots and site roads',
            at: '50% 50%',
          },
        ],
      },
    ] as {
      id: string
      num: string
      name: string
      full?: string
      status?: string
      about?: string
      mark: string
      /** `zoom`: enlarged from the bottom edge within its box, to leave out its top. */
      render: { src: string; alt: string; credit: string; zoom?: number }
      stage?: string
      /** Today's pictures, two to four (PLACEHOLDERS), each with its date and phase when known. */
      today: { src: string; alt?: string; at?: string; date?: string; pct?: string; phase?: string }[]
      /** Shown on the right in place of the concept, with today's pictures called "Now". `at`: the part of a picture
       *  kept in its frame (object-position). */
      yesterday?: { src: string; alt: string; at?: string }
      latest?: string
    }[],
    /** The strip's last panel: the draft's own words and its link, with the dragon on a calm ground (17 Dec 2026). */
    end: {
      /** Behind the close, 10px in from the screen's edges: the airport at dusk, the user's pick (17 Dec 2026).
       * Its credit is still to come. */
      image: { src: '/images/calm/airport-dusk.webp', alt: '', credit: 'Render · credit to come' },
      text: 'Architectural vision and dated site photography stand side by side — never blended, never cropped.',
      link: { label: 'Full project dossier', href: '#dossier' },
    },
  },
  /**
   * The masterplan, after GMC City now (17 Dec 2026), laid out like the user's reference (two short titles over a
   * wide picture, a tall card in the middle). Scrolling on, the card grows to fill the screen in the sector map's
   * terracotta, and the sector map follows. Copy chosen from the user's masterplan drafts ("The masterplan
   * blueprint", "Follow the rivers"): only the opening of the story here. The picture is a PLACEHOLDER.
   */
  masterplan: {
    left: 'Follow the rivers.',
    right: 'The masterplan blueprint.',
    image: { src: '/images/gmc/dam-valley.jpg', alt: '', credit: 'Photo · credit to come' },
    card: {
      text: 'The plan runs north to south, from the Chudzom and Jigmecholing foothills to the southern airport gateway, shaped by its rivers and streams.',
      link: { label: 'Open the masterplan', href: '#masterplan' },
    },
  },
  /**
   * The map after the masterplan (17 Dec 2026): the home page's sector map, but stopping at the masterplan's six
   * districts (the user's draft), north to south. Pictures and lines are PLACEHOLDERS from the library; the area
   * is the same sourced figure as on the home page.
   */
  districts: {
    /** 17 Dec 2026: the script says Masterplan; the title joins the masterplan's two lines ("Follow the rivers." and
     *  "The masterplan blueprint.") into one, set in steps that wind like a river. */
    script: 'Masterplan',
    heading: ['A blueprint', 'that follows', 'the rivers'],
    sectors: [
      {
        image: '/images/gmc/campus-stream.jpg',
        text: 'Universities and research campuses in the northern foothills, where the plain meets the mountains.',
        now: '/images/site/foothills-now.webp',
      },
      {
        image: '/images/gmc/stupa.jpg',
        text: 'Monasteries, retreats and quiet places for practice along the sacred Mau Chhu.',
        now: '/images/site/spiritual-now.webp',
      },
      {
        image: '/images/gmc/campus-park.jpg',
        text: 'The north–south public corridor of timber civic buildings, parks and river walks at the heart of the city.',
        now: '/images/site/oldtown-aerial.webp',
      },
      {
        image: '/images/gmc/bridge-hall-interior.jpg',
        text: 'A centre for green and digital finance, under the region’s own laws.',
        now: '/images/site/choego-day.webp',
      },
      {
        image: '/images/gmc/rice-fields.jpg',
        text: 'Rice paddies and farming technology on the eastern plains, keeping food, forest and water in balance.',
        now: '/images/site/farmland-now.webp',
      },
      {
        image: '/images/gmc/airport-night.jpg',
        text: 'The southern gateway: the international airport and the links to the region and the world.',
        // the drawer's "Now": the user's site photo (16 Dec 2026); the other districts use the drawer's placeholder
        now: '/images/site/site-airfield.webp',
      },
    ],
    stops: [
      'North Foothills & Campuses',
      'Mindfulness & Spiritual Quarter',
      'Civic Spine & Centre',
      'Financial & Digital Quarter',
      'East Agritech Paddies',
      'South Gate & Airport',
    ],
    stopLabel: 'District',
    area: { label: 'Spanning over', value: 4046, unit: 'km²', source: 'gmc.bt', asOf: '23 Nov 2026' },
    /**
     * Each district's area on the map (17 Dec 2026), traced from the user's reference plan ("6 districts on the
     * Gelephu SAR plan") onto gmc-outline.svg's viewBox (0 0 1389.3 678.6): corner points, and where its name sits.
     * Indicative shapes, not survey lines.
     */
    /* 20 Dec 2026: the outer corners run past the outline and the shapes meet, so each district's edge is the real
       outline where it has one (the map clips them to it). The inner borders stay as traced.
       `at`: where its pin stands, near the top edge so the name above it clears the yellow line. */
    areas: [
      {
        points: '560,-40 985,-40 985,150 962,345 810,329 585,318 400,318 400,200',
        at: [690, 84],
      },
      { points: '-40,300 400,318 585,318 583,446 586,720 -40,720', at: [170, 538] },
      { points: '585,318 810,329 822,455 770,445 770,720 586,720 583,446', at: [698, 385] },
      { points: '810,329 962,345 978,486 822,455', at: [894, 415] },
      {
        points: '985,-40 1450,-40 1450,720 1000,720 978,486 962,345 985,150',
        at: [1165, 338],
      },
      { points: '770,445 822,455 978,486 1000,720 770,720', at: [880, 500] },
    ] as { points: string; at: [number, number] }[],
    /**
     * The drawer that opens from a district (17 Dec 2026), as clean as the user's reference: the category over a
     * fine line, the picture, the name, its line and the oval link to the 3D experience. Categories are GMC's core industries (gmc.bt) as
     * they fit each district; the civic one has none of its own. The button's target is a PLACEHOLDER.
     */
    drawer: {
      link: { label: 'Explore 3D experience', href: '#' },
      /** A quieter second link under it (17 Dec 2026). PLACEHOLDER target. */
      more: { label: 'See full project', href: '#' },
      /** Now / Concept over the picture (the user's ask, 16 Dec 2026): the district as it is today, or as planned.
       *  Each district's `now` is a photo from the user's GMC image library (16 Dec 2026); this one, the misty
       *  Gelephu hills, stands in for any district without one. */
      view: { label: 'Show the district now or as planned', now: 'Now', concept: 'Concept' },
      now: '/images/gmc/misty-valley.jpg',
      prev: 'Previous district',
      next: 'Next district',
      close: 'Close',
      categories: [
        'Education and Knowledge',
        'Spiritual',
        'Civic life',
        'Finance and Digital Assets',
        'Agri-Tech and Forestry',
        'Aviation and Logistics',
      ],
    },
  },
  /**
   * Gelephu, at a glance (feedback by section, 04, 17 Dec 2026): a 3 × 3 woven grid after the paper card
   * reference, in the live site's colours (bronze tiles, cream cards; the user's pick). Photo tiles hold a paper
   * card (an italic label, one large figure, one short line); bronze tiles carry the title and short lines in Lora.
   * Only confirmed figures (the 35 rivers, 18 projects and 64,000 trees are out until GMC confirms them). Area,
   * share of Bhutan, the two parks, the date and the eight sectors: gmc.bt, checked 23 Nov 2026; the six districts
   * as on the masterplan map; 108 Jangchub Chortens: Project 108. The wild's photo is a PLACEHOLDER (forest) until
   * there is one of the parks' wildlife.
   */
  glance: {
    tiles: [
      {
        kind: 'card',
        image: '/images/gmc/misty-valley.jpg',
        alt: 'Mist over the forested valleys of southern Bhutan.',
        label: 'the land',
        value: '4,046',
        line: 'km² of Bhutan, a Special Administrative Region',
      },
      { kind: 'title', lines: ['Gelephu,', 'at a glance'] },
      {
        kind: 'card',
        image: '/images/site/p108-raising.webp',
        alt: 'A volunteer raising one of the 108 Jangchub Chortens.',
        label: 'the chortens',
        value: '108',
        line: 'Jangchub Chortens, raised by volunteers',
      },
      { kind: 'figure', before: 'about', value: '1/10', after: 'of Bhutan' },
      {
        kind: 'card',
        image: '/images/site/foothills-now.webp',
        alt: 'Forest on the foothills at the edge of Gelephu.',
        label: 'the wild',
        value: '2',
        line: 'protected forests at its edges, Royal Manas and Phibsoo',
      },
      { kind: 'date', value: '17.12.23', after: 'announced on National Day' },
      {
        kind: 'card',
        image: '/images/gmc/district-aerial.jpg',
        alt: 'A district of Gelephu Mindfulness City among forest and fields.',
        label: 'the districts',
        value: '6',
        line: 'districts, laid north to south along the rivers',
      },
      {
        kind: 'woven',
        before: 'a city is being',
        word: 'woven',
        href: '#act-2',
        label: 'See the city today',
      },
      {
        kind: 'card',
        image: '/images/gmc/dam-pattern.jpg',
        alt: 'The woven pattern of the dam by the river.',
        label: 'the sectors',
        value: '8',
        line: 'sectors open to investors today',
      },
    ] as (
      | { kind: 'card'; image: string; alt: string; label: string; value: string; line: string }
      | { kind: 'title'; lines: [string, string] }
      | { kind: 'figure'; before: string; value: string; after: string }
      | { kind: 'date'; value: string; after: string }
      | { kind: 'woven'; before: string; word: string; href: string; label: string }
    )[],
    /** One line under the grid, so every figure keeps its source and date (CLAUDE.md), off the cards. */
    source: 'Figures: gmc.bt, as of 23 Nov 2026',
  },
  /**
   * Gelephu, at a glance as a sheet (user, 21 Dec 2026, after their reference): four columns by two rows of thin-
   * ruled cells, a number and a label at the top of each, the figure at its foot; two photos run under several
   * cells. The same confirmed figures and sources as `glance` (gmc.bt, checked 23 Nov 2026; the districts as on
   * the masterplan map; 108 Jangchub Chortens: Project 108). Each cell's `area` is its CSS grid-area
   * (row / column / row end / column end); a photo lies under the cells that share its area.
   */
  glanceSheet: {
    kicker: 'In figures',
    title: ['Gelephu,', 'at a glance'],
    photos: [
      {
        src: '/images/gmc/misty-valley.jpg',
        alt: 'Mist over the forested valleys of southern Bhutan.',
        area: '1 / 2 / 2 / 4',
      },
      {
        src: '/images/site/p108-raising.webp',
        alt: 'Volunteers raising one of the 108 Jangchub Chortens.',
        area: '2 / 1 / 3 / 3',
      },
      {
        src: '/images/gmc/dam-pattern.jpg',
        alt: 'The woven pattern of the dam by the river.',
        area: '2 / 4 / 3 / 5',
      },
    ],
    cells: [
      { label: 'The land', value: '4,046', line: 'km², a Special Administrative Region', area: '1 / 1' },
      {
        label: 'Share of Bhutan',
        value: '1/10',
        line: 'of the kingdom, on its southern plains',
        area: '1 / 2',
        photo: true,
      },
      {
        label: 'The wild',
        value: '2',
        line: 'protected forests at its edges, Royal Manas and Phibsoo',
        area: '1 / 3',
        photo: true,
      },
      { label: 'Announced', value: '17.12.23', line: 'by His Majesty on National Day', area: '1 / 4' },
      {
        label: 'The chortens',
        value: '108',
        line: 'Jangchub Chortens, raised by volunteers',
        area: '2 / 1 / 3 / 3',
        photo: true,
      },
      {
        label: 'The districts',
        value: '6',
        line: 'districts, laid north to south along the rivers',
        area: '2 / 3',
      },
      {
        label: 'The sectors',
        value: '8',
        line: 'priority sectors open to investors',
        area: '2 / 4',
        photo: true,
      },
    ] as { label: string; value: string; line: string; area: string; photo?: boolean }[],
    source: 'Figures: gmc.bt, as of 23 Nov 2026',
  },
  /**
   * Gelephu, at a glance in two steps (user, 21 Dec 2026, after their "Types of Rest" and "Made for the pause"
   * references): the title in the middle among four scattered photos, then, a scroll on, the title to the left and
   * four cards: the land first, then the rivers, the sites and the acts.
   * Sources: 4,046 km² and the share of Bhutan, gmc.bt (checked 23 Nov 2026). The 35 rivers and streams, 14 sites
   * and 17 acts are the user's figures (21 Dec 2026), TO CONFIRM with GMCA, with a source and date, before launch.
   * The photos are from our library.
   */
  glancePause: {
    title: ['Gelephu,', 'at a glance'],
    /** Placed around the title (CSS, by index): top left, top right, right, bottom left. */
    photos: [
      { src: '/images/gmc/misty-valley.jpg', label: 'The land' },
      { src: '/images/gmc/campus-stream.jpg', label: 'The rivers' },
      { src: '/images/gmc/stupa.jpg', label: 'The sites' },
      { src: '/images/gmc/district-aerial.jpg', label: 'The city' },
    ],
    /** the line set upright beside the last photo */
    aside: 'Gelephu Mindfulness City',
    cards: [
      {
        value: '4,046',
        word: 'km² of land',
        note: 'A Special Administrative Region, about a tenth of Bhutan.',
        edge: 'The land',
      },
      {
        value: '35',
        word: 'rivers and streams',
        note: 'The rivers were here first, and the city follows them.',
        edge: 'The rivers',
      },
      {
        value: '14',
        word: 'sites',
        note: 'Between Royal Manas and Phibsoo, on the southern plains.',
        edge: 'The sites',
      },
      {
        value: '17',
        word: 'acts',
        note: 'Under the Royal Charter of February 2024, its own laws.',
        edge: 'The acts',
      },
    ],
    source: 'Land: gmc.bt, as of 23 Nov 2026 · rivers, sites and acts: to be confirmed by GMCA',
  },
  /**
   * Gelephu, at a glance as one picture (user, 21 Dec 2026, after the "Nature doesn't waste attention" reference,
   * laid out as it is): one photo across the screen, edge to edge, on the reference's grid (three columns, five
   * rows, fine lines along them); white only where a cell has a large rounded corner. The title in the top cell,
   * the four figures in the shapes (number and word only; the land first), the source and one link in the bottom
   * bar. Figures and sources as `glancePause`.
   */
  glanceShapes: {
    photo: '/images/gmc/misty-valley.jpg',
    alt: 'Mist over the forested valleys of southern Bhutan.',
    title: ['Gelephu,', 'at a glance'],
    link: { label: 'See the city today', href: '#act-2' },
  },
  /**
   * Gelephu, at a glance as a split page (user, 21 Dec 2026, after their "Creative Fashion Design" reference, laid
   * out as it is): on the left, on the white, a row of small links over a hairline, the title in terracotta with a
   * small photo over its last line, a portrait photo at the foot beside a short line and a link; on the right, one
   * photo the full height with the figures set on it (no cards): `invest.stats`, each with its source and date.
   * The line: gmc.bt facts (Royal Charter, February 2024; between Royal Manas and Phibsoo), checked 23 Nov 2026.
   */
  glanceSplit: {
    // (user, 21 Dec 2026; it was 'Gelephu,' over 'At a glance')
    title: ['Understanding GMC', 'Landscape &', 'Progress'],
    line: 'A Special Administrative Region by Royal Charter, February 2024, on the southern plains between Royal Manas National Park and Phibsoo Wildlife Sanctuary.',
    // on phones (user, 22 Dec 2026)
    lineShort:
      'A Special Administrative Region on Bhutan’s southern plains, by Royal Charter, February 2024.',
    photos: {
      portrait: {
        src: '/images/site/p108-raising.webp',
        alt: 'Volunteers raising one of the 108 Jangchub Chortens.',
      },
      main: {
        src: '/images/gmc/district-aerial.jpg',
        alt: 'A district of Gelephu Mindfulness City among forest.',
      },
    },
  },
  /** The second section, the ink river (user's artifact, 20 Dec 2026). Its place names are drawn in inkRiver.js. */
  rivers: {
    /** Three lines, each with one picture in a stepped shape, at an uneven place in each so it reads naturally
     *  (user, 20 Dec 2026). The pictures are PLACEHOLDERS from our library. */
    heading: [
      ['The rivers', { picture: '/images/gmc/campus-stream.jpg' }, 'were here first.'],
      ['Gelephu Mindfulness City follows them', { picture: '/images/gmc/district-aerial.jpg' }],
      ['across', { picture: '/images/gmc/rice-fields.jpg' }, 'the southern plains of Bhutan.'],
    ] as (string | { picture: string })[][],
  },
  welcome: {
    /**
     * The section's one statement, centred in capitals, with small rounded pictures between the words.
     * PLACEHOLDER copy (facts from gmc.bt) and pictures. (The previous version's Welcome text stays on the
     * home page only; tried here and taken back, 17 Dec 2026.)
     */
    statement: [
      'Gelephu Mindfulness City',
      { pill: '/images/gmc/stupa.jpg' },
      'is',
      { pill: '/images/gmc/meditation-courtyard.jpg' },
      'a Special Administrative Region of Bhutan,',
      { pill: '/images/gmc/rice-fields.jpg' },
      // 17 Dec 2026: was "shaped by nature, culture and compassion", which the principles section says next. Now it
      // ends on place and change: the southern plains (gmc.bt) and a city still being built. "Rising" also lets
      // the last phrase take a line of its own.
      'rising on its southern plains',
    ] as (string | { pill: string })[],
    /** Not shown since 17 Dec 2026; kept for later. */
    link: { label: 'About GMC', href: '#principles' },
    /** Not shown now; kept for later. */
    image: '/images/gmc/stupa.jpg',
    imageAlt: 'A stupa above the forest at Gelephu Mindfulness City',
    /** Small label above the title. */
    kicker: 'What GMC is',
    /** A short paragraph under the title (facts from gmc.bt, checked 23 Nov 2026). PLACEHOLDER copy until the user sends theirs. */
    body: 'A Special Administrative Region of Bhutan, shaped by nature, culture and compassion.',
    /** Three lines, centred in the card; the letters fill in with the scroll. */
    title: ['Where nature', 'and culture shape', 'a mindful city'],
    inset: '/images/gmc/rice-fields.jpg',
    /** One line under the title, set as wide as the title (gmc.bt, checked 23 Nov 2026). */
    line: 'A Special Administrative Region of the Kingdom of Bhutan',
    /**
     * The four acts this page tells (the user's storyline, 16 Dec 2026), shown as numerals under the line.
     * Hover shows a glimpse of the act; a click goes to its first section. Pictures are PLACEHOLDERS from
     * our own set until the user sends the real ones. Acts II-IV link to anchors their sections will carry.
     */
    acts: [
      {
        numeral: 'I.',
        title: "His Majesty's vision and the arrival",
        href: '#vision',
        image: '/images/vision-his-majesty.webp',
      },
      {
        numeral: 'II.',
        title: 'Vision and reality, and the timeline',
        href: '#act-2',
        image: '/images/gmc/district-aerial.jpg',
      },
      {
        numeral: 'III.',
        title: 'The masterplan of GMC',
        href: '#act-3',
        image: '/images/gmc/dam-valley.jpg',
      },
      {
        numeral: 'IV.',
        title: 'Opportunities, people, and how investors take part',
        href: '#act-4',
        image: '/images/gmc/market.jpg',
      },
    ],
  },
  /**
   * The third section, His Majesty's vision, in the layout of the user's reference image (16 Dec 2026).
   * Words, portrait and link come from `vision` below; this adds the small second picture.
   */
  vision: {
    /** The attribution in two parts, one at each side of the pictures. */
    who: 'His\u00a0Majesty The\u00a05th\u00a0King\u00a0of\u00a0Bhutan',
    when: 'National\u00a0Day\u00a0Address, 17\u00a0December\u00a02023',
    /** Behind the portrait, to its right (20 Dec 2026). From the moodboard: its credit and rights are to be confirmed. */
    work: {
      src: '/images/zhabtog-work.jpg',
      alt: 'Zhabtog volunteers clearing ground in Gelephu',
    },
    /** Behind the portrait, to its left. Credit to come. */
    inset: {
      src: '/images/zhabtog-volunteers.webp',
      alt: 'His Majesty walking with Zhabtog volunteers in Gelephu',
    },
  },
  /**
   * After the priority sectors (16 Dec 2026): the user's "Your thread starts here" section (thread-section.zip,
   * from Figma 2756-11889), its words and links unchanged. The links are the main site's routes, not built here yet.
   */
  /** The leadership section's link on /calm (the user's ask, 16 Dec 2026). The full list will live on its own page,
   *  not built yet: the link is a placeholder until then. */
  peopleCta: { label: 'See all members', href: '/leadership' },
  /**
   * The Authority (feedback by section, 12, 17 Dec 2026): the calm page's copy for the leadership section, over the
   * shared `people` (the main site keeps its own words).
   */
  authority: {
    script: 'The Authority',
    title: ['Held in trust', 'for Bhutan'],
    chair: 'GMCA Board of Directors · Chaired by His Majesty The King',
    body: 'Bhutanese and global minds, guiding the city across aviation, infrastructure, law, education and green finance.',
    /** Shown beside the heading, in this order (user, 21 Dec 2026: Siddharth Shah first, then the two co-chief
     *  executives, and the quotes under them are taken out). `portrait` replaces the shared one, framed to match the others. */
    featured: [
      {
        name: 'Siddharth Shah',
        role: 'Board Director',
        portrait: '/images/board/siddharth-shah-portrait.webp',
      },
      { name: 'Seow Hiang Lee', role: 'Co-Chief Executive Officer and Board Member' },
      { name: 'Yee Ean Pang', role: 'Co-Chief Executive Officer and Board Member' },
    ] as { name: string; role: string; portrait?: string }[],
  },
  /** The calm footer's landscape (the user's picture, 16 Dec 2026): misty forested hills over the valley. The main
   *  site's footer keeps its rice fields. */
  footerScene: '/images/gmc/misty-valley.jpg',
  /**
   * The misty footer (feedback by section, 14, 17 Dec 2026): its copy, for the calm page only (the shared `footer`
   * keeps the links, socials, languages and small print, the same as the live site's).
   */
  mistFooter: {
    line: 'The river carries on.',
    address: 'Gelephu Mindfulness City Authority, Gelephu, Sarpang, Bhutan.',
    wordmark: 'Gelephu Mindfulness City',
    note: 'His Majesty\u2019s vision, woven by many hands',
    alt: 'Mist over forested hills in southern Bhutan.',
  },
  /** The sectors heading on /calm (the user's wording, 16 Dec 2026); the main site keeps "The eight priority sectors". */
  sectorsTitle: ['Mindful Prosperity', 'sectors'],
  /** One short line for each sector card on /calm, in the order of `invest.sectors.items` (21 Dec 2026): shortened from
   *  the invest page's sector texts (content/investPage.ts, gmc.bt, checked 23 Nov 2026). For GMCA to confirm. */
  sectorLines: [
    'Sacred temples, retreats and the Project 108 corridor.',
    'Sowa Rigpa healing and modern care, side by side.',
    'Schools, universities and research in the northern foothills.',
    'Organic farming, forestry and cold-chain processing.',
    'Hydropower, solar and battery storage.',
    'Services regulated by GFSO and the Gelephu Central Bank.',
    'The international airport, with road and rail to Assam.',
    'River trails, festivals and mindful places to stay.',
  ],
  thread: {
    /** The lead-in, in Lora Italic (from the user's reference, 16 Dec 2026, as on the main site's Take part) */
    script: 'Take part',
    /** two lines, as on the live site's Take part (feedback by section 11, 17 Dec 2026) */
    title: ['Your thread', 'starts here.'],
    /** the copy from the feedback by section, 11 (17 Dec 2026) */
    body: 'Five ways into Gelephu Mindfulness City.',
    /** The picture behind the title and cards: Project 108's stupa in the forest (16 Dec 2026, the user asked for
     *  a more prominent, mindful temple picture in place of the blurred rice fields). */
    backdrop: '/images/gmc/stupa.jpg',
    /** Each card: its call to action (written 16 Dec 2026 at the user's request) and the picture in its window. */
    paths: [
      {
        name: 'Invest',
        text: 'Find your sector.',
        href: '/invest',
        cta: 'Talk to the desk',
        image: '/images/gmc/market.jpg',
      },
      {
        name: 'Live',
        text: 'Homes as the first quarters open.',
        href: '/live-work',
        cta: 'See the quarters',
        image: '/images/gmc/campus-park.jpg',
      },
      {
        name: 'Work',
        text: 'Help build the city.',
        href: '/careers',
        cta: 'See open roles',
        image: '/images/gmc/school-atrium.jpg',
      },
      {
        name: 'Visit',
        text: 'Trails, murals, the Experience Centre.',
        href: '/visit',
        cta: 'Plan your trip',
        image: '/images/gmc/river-bridge.jpg',
      },
      {
        name: 'Participate',
        text: 'Volunteer. Be heard. Join Project 108.',
        href: '/participate',
        cta: 'Join in',
        image: '/images/gmc/stupa.jpg',
      },
    ],
  },
  /** "Your thread starts here" as the previous version had it (user, 21 Dec 2026): its picture and six cards. The words
   *  are that version's (`thread` below), a little shorter, without its two figures that had no source ("14" sacred
   *  sites, "100%" online); the links go to this version's pages. */
  threadPicture: {
    script: 'Take part',
    title: ['Your thread', 'starts here'],
    image: '/images/gmc/campus-stream.jpg',
    // `image` shows on the card's back, on hover (user, 21 Dec 2026). A first pick; never a photo of His Majesty here:
    // his are shown whole and still.
    doors: [
      {
        title: 'Invest',
        image: '/images/gmc/district-aerial.jpg',
        text: 'Find your sector, read the rules, and talk to the Economic Development Group.',
        href: '/invest',
      },
      {
        title: 'Live',
        image: '/images/gmc/hotel-street.jpg',
        text: 'Housing, schools and health care as the first quarters open.',
        href: '/live-work',
      },
      {
        title: 'Work',
        image: '/images/gmc/bridge-hall-interior.jpg',
        text: 'Roles at the Authority and across the companies building the city.',
        href: '/careers',
      },
      {
        title: 'Visit',
        image: '/images/gmc/market.jpg',
        text: 'Plan a trip: the Experience Centre, the sacred sites, the river trails.',
        href: '/visit',
      },
      {
        title: 'Participate',
        image: '/images/zhabtog-work.jpg',
        text: 'Open consultations, Zhabtog volunteering, and Project 108.',
        href: '/participate',
      },
      {
        title: 'Immigration',
        image: '/images/gmc/airport-interior.jpg',
        text: 'Online E-Visas, work and special passes, Indian e\u2011Permits.',
        href: 'https://immigration.gmc.bt',
        site: 'immigration.gmc.bt',
      },
    ] as { title: string; image: string; text: string; href: string; site?: string }[],
  },
}

export const welcome = {
  /** "WELCOME <script>to</script> GELEPHU" */
  lead: { before: 'Welcome', script: 'to', after: 'Gelephu' },
  /** Stacked big title, one entry per line. */
  title: ['Where nature', 'and culture', 'shape a', 'mindful', 'city'],
  /** Floating photo cards around the title (position/size live in the CSS, in this order). */
  cards: [
    '/images/gmc/rice-fields.jpg',
    '/images/gmc/market.jpg',
    '/images/gmc/stupa.jpg',
    '/images/gmc/river-bridge.jpg',
    '/images/gmc/campus-park.jpg',
    '/images/gmc/dam-valley.jpg',
  ],
}

/** The GMC mark, read as a map: a river through the middle, the four woven quadrants playing video. */
export const weave = {
  script: 'The mark',
  heading: ['The weave opens', 'onto the city'],
  body: [
    'A river runs through the middle of it in a single S-curve, and the four woven quadrants are the ground that river divides, two above and two below. Around them, pinwheel corners in indigo and slate turn the square the way a mandala turns. One tile, in saffron, is left bright.',
  ],
  /** Placeholder until the four quadrant clips arrive: each quadrant shows a different part of this one video. */
  video: { src: '/video/hero.mp4', poster: '/images/hero-video-poster.jpg' },
  quadrants: ['The plain', 'The water', 'The site', 'The craft'],
  pause: 'Pause the videos',
  play: 'Play the videos',
}

export const about = {
  script: 'About',
  heading: ['A land of forest,', 'rivers and', 'mindful living'],
  /**
   * One picture and one short line per sector, in the same order as `stops`; they change as the line
   * reaches each sector. Pictures: the client renders also used in Stories. Lines are PLACEHOLDER copy.
   */
  sectors: [
    {
      image: '/images/gmc/stupa.jpg',
      text: 'Monasteries, retreats and quiet places for practice, at the heart of a city built around mindfulness.',
    },
    {
      image: '/images/gmc/meditation-courtyard.jpg',
      text: 'Care for body and mind together, from traditional medicine to modern clinics and wellness retreats.',
    },
    {
      image: '/images/gmc/campus-stream.jpg',
      text: 'Campuses and research that bring universities from around the world together with Bhutan\u2019s own ways of learning.',
    },
    {
      image: '/images/gmc/rice-fields.jpg',
      text: 'Farming and forestry that grow food and timber while keeping the plains and the forest in balance.',
    },
    {
      image: '/images/gmc/bridge-hall-interior.jpg',
      text: 'Hydropower, solar and geothermal energy, and the technologies built on clean power.',
    },
    {
      image: '/images/gmc/campus-park.jpg',
      text: 'A financial centre for green and digital finance, under the region\u2019s own laws.',
    },
    {
      image: '/images/gmc/airport-night.jpg',
      text: 'The air and land links that connect the city to the region and to the world.',
    },
    {
      image: '/images/gmc/hotel-street.jpg',
      text: 'Journeys through forest, rivers and the city itself, for visitors who come to slow down.',
    },
  ],
  /**
   * The eight priority sectors (gmc.bt, checked 23 Nov 2026), in order around the GMC outline.
   * The line stops at each one while the section is pinned.
   */
  stops: [
    'Spiritual',
    'Health and Wellness',
    'Education and Knowledge',
    'Agri-Tech and Forestry',
    'Green Energy and Technologies',
    'Finance and Digital Assets',
    'Aviation and Logistics',
    'Tourism',
  ],
  /** Small script word on the floating tag, before the stop number. */
  stopLabel: 'Sector',
  /** Under the list: the area counts up as the line goes round, landing on the full figure. */
  area: { label: 'Spanning over', value: 4046, unit: 'km²', source: 'gmc.bt', asOf: '23 Nov 2026' },
}

/**
 * The Vision (brief, chapter 02: "It began with a royal vision."). His Majesty's National Day address.
 * The passage is the exact wording supplied by the client (24 Nov 2026): never edit or paraphrase it. The photo of His Majesty is shown whole and still; its credit is to come.
 */
export const vision = {
  script: 'It began with',
  kicker: "His Majesty's vision",
  title: ['A royal', 'vision'],
  image: {
    src: '/images/vision-his-majesty.webp',
    width: 1234,
    height: 1742,
    alt: 'His Majesty The King of Bhutan speaking at a podium on National Day.',
    credit: 'Photo credit to come',
  },
  quote:
    // 17 Dec 2026: copy from the feedback by section (05), dashes removed. Check the wording against the official
    // address before launch.
    "This project is not just an infrastructure development. It is a People's Project, a nation building effort, a lifeline for Bhutan, for our economy, security, sovereignty, and ultimately, our future.",
  /** Set in the script font under the quote. */
  // the date held on one line (non-breaking spaces)
  attribution: 'His Majesty The King of Bhutan, National Day Address, 17\u00a0December\u00a02023',
  /** Placeholder link until the story page exists. */
  cta: { label: 'Read the story', href: '#story' },
}

/**
 * Invest (for investors), after the Vision. Rebuilt from the fourth reference recording.
 * Part 1, the numbers: pinned; each step wipes up a new full-screen picture and a new card.
 * Every number needs a source and an "as of" date. Only the area is verified (gmc.bt); the other three
 * come from the demo screenshot and are marked illustrative until GMC confirms them.
 * Pictures: client renders in /images/gmc (24 Nov 2026). Full-screen backgrounds use only the 2000px-wide ones.
 */
export const invest = {
  /** The one full-screen picture behind all four figures (shown still and whole). */
  statsBackground: '/images/gmc/masterplan-aerial.jpg',
  stats: [
    {
      value: '4,046',
      unit: 'km²',
      label: 'Special Administrative Region',
      source: 'gmc.bt',
      asOf: '23 Nov 2026',
      photo: '/images/gmc/district-aerial.jpg',
    },
    {
      value: '35',
      label: 'Rivers crossing the site',
      source: 'Illustrative demo data',
      asOf: 'TBC',
      photo: '/images/gmc/dam-valley.jpg',
    },
    {
      value: '18',
      label: 'Projects under construction',
      source: 'Illustrative demo data',
      asOf: 'TBC',
      photo: '/images/gmc/river-bridge.jpg',
    },
    {
      value: '64,000',
      label: 'Trees in the nursery',
      source: 'Illustrative demo data',
      asOf: 'TBC',
      photo: '/images/gmc/timber-landmark.jpg',
    },
  ],
  /**
   * Part 2: the sectors, rebuilt from the fifth reference recording: centred heading block, then a row of
   * four cards (image + title) that pages sideways while pinned. Names as in the client's screenshot;
   * body line from the same screenshot. Images: client renders in /images/gmc (24 Nov 2026).
   */
  sectors: {
    script: 'Opportunities',
    kicker: 'For investors',
    title: ['The eight', 'priority sectors'],
    body: 'Open calls, partnerships and tenders, with deadlines.',
    prev: 'Prev',
    next: 'Next',
    /** Under the card row. Placeholder link until the investor enquiry page exists. */
    cta: { label: 'Inquire more', href: '#inquiry' },
    /** Names and order from the user's sector board (21 Dec 2026), the same as the invest page's. */
    items: [
      { name: 'Spiritual & Mindfulness', image: '/images/gmc/stupa.jpg' },
      { name: 'Health & Wellness', image: '/images/gmc/meditation-courtyard.jpg' },
      { name: 'Education & Knowledge', image: '/images/gmc/school-atrium.jpg' },
      { name: 'Agri-Tech & Forestry', image: '/images/gmc/rice-fields.jpg' },
      { name: 'Green Energy & Tech', image: '/images/gmc/dam-pattern.jpg' },
      { name: 'Finance & Digital Assets', image: '/images/gmc/campus-park.jpg' },
      { name: 'Aviation & Logistics', image: '/images/gmc/airport-interior.jpg' },
      { name: 'Tourism & Hospitality', image: '/images/gmc/hotel-street.jpg' },
    ],
  },
}

/**
 * Stories: how each of the eight sectors could look, rebuilt from the sixth reference recording.
 * Titles are the eight priority sectors (gmc.bt, as in the About map). Heading and body copy are
 * PLACEHOLDER. Images: client renders in /images/gmc, the larger ones (the card fills the screen).
 * Story links are placeholders until the story pages exist.
 */
export const stories = {
  script: 'Sector',
  kicker: 'Stories',
  title: ['How the city', 'takes shape'],
  body: 'Placeholder: eight priority sectors, eight parts of one city. Step along the path to see how each one could look.',
  read: "Let's Explore",
  /* "Prev sector" / "Next sector" on wide screens; the noun is dropped on phones. */
  prev: 'Prev',
  next: 'Next',
  navNoun: 'sector',
  /**
   * Vision / Today: each story's render (the vision) can be switched to a photo of its site as it is now.
   * The `today` photos are PLACEHOLDERS (one stand-in photo for all eight) until real site photos arrive;
   * the note says so on screen.
   */
  compare: {
    vision: 'Vision',
    today: 'Today',
    label: 'Show the vision or the site today',
    note: 'Placeholder photo · site photos to come',
  },
  items: [
    {
      name: 'Spiritual',
      image: '/images/gmc/stupa.jpg',
      href: '#story-spiritual',
      today: '/images/hero-video-poster.jpg',
    },
    {
      name: 'Health and Wellness',
      image: '/images/gmc/meditation-courtyard.jpg',
      href: '#story-wellness',
      today: '/images/hero-video-poster.jpg',
    },
    {
      name: 'Education and Knowledge',
      image: '/images/gmc/campus-stream.jpg',
      href: '#story-education',
      today: '/images/hero-video-poster.jpg',
    },
    {
      name: 'Agri-Tech and Forestry',
      image: '/images/gmc/rice-fields.jpg',
      href: '#story-agritech',
      today: '/images/hero-video-poster.jpg',
    },
    {
      name: 'Green Energy and Technologies',
      image: '/images/gmc/bridge-hall-interior.jpg',
      href: '#story-energy',
      today: '/images/hero-video-poster.jpg',
    },
    {
      name: 'Finance and Digital Assets',
      image: '/images/gmc/campus-park.jpg',
      href: '#story-finance',
      today: '/images/hero-video-poster.jpg',
    },
    {
      name: 'Aviation and Logistics',
      image: '/images/gmc/airport-night.jpg',
      href: '#story-aviation',
      today: '/images/hero-video-poster.jpg',
    },
    {
      name: 'Tourism',
      image: '/images/gmc/hotel-street.jpg',
      href: '#story-tourism',
      today: '/images/hero-video-poster.jpg',
    },
  ],
}

/**
 * Chapter 06 · The People: the GMCA Board of Directors, from the user's screenshot of the board listing.
 * Portraits to come from the user (`portrait: null` leaves an empty slot until then).
 */
export const people = {
  script: 'Leadership',
  title: ['Woven by', 'many hands'],
  chair: 'GMCA Board of Directors · Chaired by His Majesty The King',
  body: 'Global and Bhutanese stewardship across aviation, infrastructure, law, education and green finance.',
  /** The board is shown in groups (left: the group's name; right: its portraits). */
  groups: [
    { id: 'executive', title: ['Co-Chief', 'Executives'] },
    { id: 'board', title: ['Board of', 'Directors'] },
  ],
  members: [
    {
      name: 'Seow Hiang Lee',
      portrait: '/images/board/seow-hiang-lee.webp',
      group: 'executive',
      role: 'Co-Chief Executive Officer & Board Member',
      bio: 'Founding CEO of Changi Airport Group (2009–2024); led Jewel Changi and Terminal 4.',
    },
    {
      name: 'Yee Ean Pang',
      portrait: '/images/board/yee-ean-pang.webp',
      group: 'executive',
      role: 'Co-Chief Executive Officer & Board Member',
      bio: 'Former Director General of Investments at AIIB and CEO of Surbana Jurong Capital.',
    },
    {
      name: 'Siddharth Shah',
      portrait: '/images/board/siddharth-shah.webp',
      group: 'board',
      role: 'Board Director',
      bio: 'Partner at Khaitan & Co; 25 years in corporate law, investment funds and regulatory advisory.',
    },
    {
      name: "Joichi 'Joi' Ito",
      portrait: '/images/board/joi-ito.webp',
      group: 'board',
      role: 'Board Member · CEO, Gelephu Investment and Development Corporation',
      bio: 'President of Chiba Institute of Technology; former Director of MIT Media Lab (2011–2019).',
    },
    {
      name: 'Dasho Arun Kapur',
      portrait: '/images/board/arun-kapur.webp',
      group: 'board',
      role: 'Board Member',
      bio: "Founder of Druk Gyalpo's Institute (DGI) and architect of the Bhutan Baccalaureate.",
    },
    {
      name: 'Lauren Chung',
      portrait: '/images/board/lauren-chung.webp',
      group: 'board',
      role: 'Board Member',
      bio: 'CEO of Teneo Asia-Pacific Strategy & Communications; Co-Chair, WEF Global Future Council on Trade.',
    },
    {
      name: 'Dechen Dorji',
      portrait: '/images/board/dechen-dorji.webp',
      group: 'board',
      role: 'Board Member',
      bio: 'Vice President for Asia, Wildlife Conservation at WWF-US; first Coordinator of De-suung.',
    },
    {
      name: 'Sonam Choden',
      portrait: '/images/board/sonam-choden.webp',
      group: 'board',
      role: 'Board Member',
      bio: "Program Officer at His Majesty's Secretariat; civil engineer and Certified Arbitrator.",
    },
    {
      name: 'Jigdrel Singay',
      portrait: '/images/board/jigdrel-singay.webp',
      group: 'board',
      role: 'Board Member',
      bio: 'Associate Director of GreenDigital (GDL / GIDC); led the 600 MW green HPC data centre FDI.',
    },
  ] as {
    name: string
    group: 'executive' | 'board'
    role: string
    bio: string
    portrait?: string
  }[],
}

/**
 * Partners: the house heading and a slow, endless row of partner logos, all in one colour, no tiles.
 * Logos from the user (24 Nov 2026), converted to brown on transparent and trimmed to the ink.
 * `scale` evens out how big each looks: same visual area whatever its shape (wide marks shorter, compact
 * marks taller), nudged for how heavy or light its strokes are.
 */
export const partners = {
  script: 'Together',
  title: ['Our partners'],
  logos: [
    { name: 'BIG', src: '/images/partners/big.png', scale: 0.94 },
    { name: 'Changi Airport Singapore', src: '/images/partners/changi.png', scale: 1.3 },
    { name: 'Arup', src: '/images/partners/arup.png', scale: 0.83 },
    { name: 'MQDC', src: '/images/partners/mqdc.png', scale: 0.91 },
    { name: 'SOM', src: '/images/partners/som.png', scale: 1.17 },
    { name: 'Teneo', src: '/images/partners/teneo.png', scale: 0.74 },
    { name: 'ERM', src: '/images/partners/erm.png', scale: 1.07 },
    { name: 'Bensley', src: '/images/partners/bensley.png', scale: 0.63 },
    { name: 'Cumberland, a DRW company', src: '/images/partners/cumberland.png', scale: 0.73 },
    { name: 'BIT', src: '/images/partners/bit.png', scale: 1.04 },
  ] as { name: string; src: string; scale: number }[],
}

/**
 * The people's project: the Zhabtog (national volunteer service) call, copy from the user's screenshot.
 * Photo from the user (GMCA Zhabtog programme). The 40,000 figure still needs a source + as-of date.
 */
export const zhabtog = {
  script: "The people's project",
  title: ['Zhabtog & Pelsung', 'volunteers'],
  place: '40,000 community builders, Gelephu',
  quote:
    "Forty thousand hands came to the Mau Chhu river banks together to raise 108 Jangchub Chortens in a single day, because this is the people's project.",
  actions: {
    primary: { label: 'Join Zhabtog & Volunteering', href: '#volunteer' },
    secondary: { label: 'Read Zhabtog dispatch', href: '#zhabtog-dispatch' },
  },
  image: {
    src: '/images/zhabtog-volunteers.webp',
    alt: 'Zhabtog volunteers in uniform walking along a road in Gelephu',
    credit: 'Photo: GMCA · Zhabtog volunteer programme',
  },
}

/**
 * Chapter 07 · Take part, "Your thread starts here": six ways in, as cards scattered over one still render.
 * Copy from the user's screenshot of the earlier build.
 */
export const thread = {
  script: 'Take part',
  title: ['Your thread', 'starts here'],
  image: '/images/gmc/campus-stream.jpg',
  doors: [
    {
      title: 'Invest',
      text: 'Find your sector, read the rules, and talk to the Economic Development Group.',
      href: '#invest',
    },
    { title: 'Live', text: 'Housing, schools and health care as the first quarters open.', href: '#live' },
    {
      title: 'Work',
      text: 'Roles at the Authority and across the companies building the city via GMC dot.OFFER.',
      href: '#work',
    },
    {
      title: 'Visit',
      text: 'Plan a trip: the Experience Centre, the 14 Royal Kasho sacred sites, the river trails.',
      href: '#visit',
    },
    {
      title: 'Participate',
      text: 'Open consultations, Zhabtog volunteering, and Project 108.',
      href: '#zhabtog',
    },
    {
      title: 'Immigration',
      text: '100% online E-Visas, Employment & Special Passes, Indian e-Permits, and vehicle border registration.',
      href: 'https://immigration.gmc.bt',
      site: 'immigration.gmc.bt',
    },
  ] as { title: string; text: string; href: string; site?: string }[],
}

/**
 * FAQ, after Take part. Questions and the first answer from the user's screenshots of gmc.bt (24 Nov 2026).
 * Answers 2, 3 and 5 are written from facts already on this page (verified on gmc.bt, 23 Nov 2026);
 * answer 4 is a placeholder until the gmc.bt text arrives.
 */
export const faq = {
  script: 'Good to know',
  title: ['Frequently', 'asked questions'],
  items: [
    {
      q: 'What is Gelephu Mindfulness City (GMC) and what is its founding vision?',
      a: 'Gelephu Mindfulness City (GMC) is His Majesty King Jigme Khesar Namgyel Wangchuck\u2019s global vision to establish an oasis of mindfulness and prosperity amidst increasing global uncertainties and geostrategic challenges. It seeks to offer the world a different path of development, through \u201cMindful Prosperity\u201d, where traditional Bhutanese values of spirituality and harmony with nature blend with innovation, technology and economic vibrancy. GMC also serves as His Majesty\u2019s domestic vision to act as a catalyst to lead Bhutan\u2019s administrative reforms and economic advancement under the concept of \u201cOne Country, Two Systems\u201d as part of a Special Administrative Region (SAR).',
    },
    {
      q: 'Where is GMC located, how was it established, and what is its governance structure?',
      a: 'GMC covers 4,046 km\u00b2, about 10% of Bhutan, on the southern plains bordering Assam, between Royal Manas National Park and Phibsoo Wildlife Sanctuary. Announced by His Majesty on National Day, 17 December 2023, it was established by Royal Charter in February 2024 as a highly autonomous Special Administrative Region with its own executive, legislative and independent judicial powers.',
    },
    {
      q: 'Who leads GMC and what are its management principles?',
      a: 'GMC is led by the Gelephu Mindfulness City Authority (GMCA), whose Board of Directors is chaired by His Majesty The King. Day to day, the Authority is run by its two Co-Chief Executive Officers, with a board that brings together global and Bhutanese experience in aviation, infrastructure, law, education and green finance.',
    },
    {
      q: "What is the 'Diamond Strategy' and how are GMC and Bhutan expected to evolve?",
      a: 'Placeholder: the answer from gmc.bt goes here.',
    },
    {
      q: 'What makes GMC different from Bhutan and other jurisdictions?',
      a: 'GMC is a Special Administrative Region under \u201cOne Country, Two Systems\u201d: part of Bhutan, but with its own executive, legislative and independent judicial powers. That lets it set its own rules for business and investment while carrying Bhutanese values of mindfulness, culture and care for nature.',
    },
  ],
}

/**
 * Footer. Links merge the current gmc.bt footer (Home, About us, Map, Pillars, Gallery, People, Article, FAQ,
 * Public Consultation, Privacy Policy, Contact; Facebook, X, Instagram) with the brief's structure: the
 * ways to take part, and GMCA's official pages one click away. Hrefs are anchors on this page where the
 * section exists, placeholders otherwise.
 */
export const footer = {
  image: '/images/gmc/rice-fields.jpg',
  /** Four groups, each answering one visitor question: what is it, how do I join, what's new, who runs it. */
  columns: [
    {
      title: 'The city',
      links: [
        { label: 'About GMC', href: '#about' },
        { label: "His Majesty's vision", href: '#vision' },
        { label: 'Priority sectors', href: '#invest' },
        { label: 'Masterplan & 3D map', href: '#map' },
        { label: 'Gallery', href: '#gallery' },
      ],
    },
    {
      title: 'Take part',
      links: [
        { label: 'Invest', href: '#invest' },
        { label: 'Work & careers', href: '#work' },
        { label: 'Live', href: '#live' },
        { label: 'Visit', href: '#visit' },
        { label: 'Zhabtog volunteering', href: '#zhabtog' },
        { label: 'Project 108', href: '#project-108' },
      ],
    },
    {
      title: 'Stay informed',
      links: [
        { label: 'News & articles', href: '#news' },
        { label: 'Public consultation', href: '#consultation' },
        { label: 'People', href: '#people' },
        { label: 'FAQ', href: '#faq' },
      ],
    },
    {
      title: 'The Authority',
      links: [
        { label: 'About GMCA', href: '#gmca' },
        { label: 'Leadership', href: '#people' },
        { label: 'Legislation', href: '#legislation' },
        { label: 'Notices', href: '#notices' },
        { label: 'Publications', href: '#publications' },
        { label: 'Contact', href: '#contact' },
      ],
    },
  ],
  connect: 'Connect',
  legal: [
    { label: 'Privacy policy', href: '#privacy' },
    { label: 'Terms of use', href: '#terms' },
    { label: 'Accessibility', href: '#accessibility' },
  ],
  cta: { label: 'Invest in GMC', href: '#invest' },
  wordmark: ['Gelephu', 'Mindfulness City'],
  place: 'Rooted in Gelephu, Bhutan',
  rights: '\u00a9 2026 Gelephu Mindfulness City Authority',
  languages: [
    { label: 'EN', lang: 'en', current: true },
    { label: '\u0f62\u0fab\u0f7c\u0f44\u0f0b\u0f41', lang: 'dz', current: false },
  ],
  social: [
    { name: 'Facebook', href: '#facebook' },
    { name: 'X', href: '#x' },
    { name: 'Instagram', href: '#instagram' },
  ] as { name: 'Facebook' | 'X' | 'Instagram'; href: string }[],
}

/**
 * The choice between the King's address and About, as a split screen: Explore (keep scrolling: it takes
 * over the screen and leads into About) or Experience (opens the 3D map). Copy is PLACEHOLDER.
 * Images: client render /images/gmc/district-aerial.jpg; a still of the 3D map (/3d-map/fallback.webp).
 */
export const choice = {
  explore: {
    script: 'Explore',
    title: ['Walk through', 'the city'],
    body: 'Keep scrolling for the land, the eight sectors and the people building GMC.',
    cue: 'Scroll to explore',
    image: '/images/gmc/district-aerial.jpg',
  },
  experience: {
    script: 'Experience',
    title: ['Fly over', 'GMC in 3D'],
    body: 'The whole region in three dimensions: its hills, its rivers and the city as planned.',
    cta: 'Open the 3D map',
    href: '#map',
    image: '/3d-map/fallback.webp',
  },
}

/** The full-screen 3D map (the GMC City 3D Section build, served from /3d-map), opened from "3D Map". */
export const map3d = {
  src: '/3d-map/index.html',
  title: 'Gelephu Mindfulness City in 3D',
  back: 'Back to GMC',
}

/** The floating stupa button, bottom-right: leads to the Project 108 page (link to come). */
export const project108 = { label: 'Project 108', href: '#project-108' }
