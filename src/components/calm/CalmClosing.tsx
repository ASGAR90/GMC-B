'use client'

import { type CSSProperties, useRef, useState } from 'react'

import { Footer } from '@/components/footer/Footer'
import { calm, faq, footer, header, people, zhabtog } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import s from './CalmClosing.module.css'
import { CalmButton } from './CalmButton'

/** The footer: the main site's own (true), or the calm one behind the mountains (false: the user's reference,
 *  16 Dec 2026, replacing the main site's footer the user had asked for earlier the same day). */
const MAIN_FOOTER = false

/** The calm footer: 'mist' is the feedback's suggested one (14, 17 Dec 2026: the misty forest full bleed, a golden
 *  tone, drifting cloud and a small white flock); 'mountains' is the earlier white card behind the mountains. */
const FOOTER_STYLE: 'mist' | 'mountains' = 'mist'

/** Zhabtog & Pelsung volunteers: hidden 16 Dec 2026 at the user's request. Its code and styles stay; true brings
 *  it back. */
const SHOW_ZHABTOG = false

/** "Woven by many hands" (the GMCA leadership) from the main site, right after "Your thread starts here" (the
 *  user's ask, 16 Dec 2026); true shows it. */
const SHOW_PEOPLE = true

/** The Board of Directors row under the co-chief executives: hidden 16 Dec 2026 at the user's request (the full list
 *  goes behind "See all members"); true brings it back. */
const SHOW_BOARD = false

/**
 * The close of the calm page (16 Dec 2026): the main site's last sections brought over in the calm guidelines, for
 * the user to change later. The leadership ("Woven by many hands"), Zhabtog & Pelsung volunteers (hidden), the FAQ
 * and the footer. Content is the home page's (`people`, `zhabtog`, `faq`, `footer` in content/home.ts), shared
 * and unchanged.
 *
 * Placed inside the investor section, so it sits on the same held ground (white with the faint contour map) and
 * there is no seam: as it arrives, "Your thread starts here" fades out and its blurred fields fade evenly back to
 * that white (the calm hand-off), then each part's words rise in.
 */
export function CalmClosing() {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const q = gsap.utils.selector(el)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      // the hand-off from the thread section: its contents out, then its fields back to white
      const thread = document.querySelector('[data-closing-leave]')
      const fields = document.querySelector('[data-thread-backdrop]')
      // (on phones, after the thread's words have faded, which happens later there: see below)
      const narrow = () => window.innerWidth <= 700
      const span = {
        trigger: el,
        start: () => (narrow() ? 'top 45%' : 'top 95%'),
        end: () => (narrow() ? 'top 15%' : 'top 35%'),
        scrub: 0.6,
        refreshPriority: -1,
      }
      if (thread)
        gsap.fromTo(
          thread,
          { autoAlpha: 1 },
          {
            autoAlpha: 0,
            ease: 'none',
            immediateRender: false,
            // as it scrolls away, while the Authority comes up under it (was: in place before it moved, which left
            // most of a screen empty; user, 17 Dec 2026)
            scrollTrigger: {
              trigger: thread,
              // phones: once it has been read
              start: () => (narrow() ? 'bottom 60%' : 'bottom 90%'),
              end: () => (narrow() ? 'bottom 25%' : 'bottom 40%'),
              scrub: 0.6,
              refreshPriority: -1,
            },
          },
        )
      if (fields)
        gsap.fromTo(
          fields,
          { autoAlpha: 1 },
          { autoAlpha: 0, ease: 'none', immediateRender: false, scrollTrigger: span },
        )

      // The calm entrance on each part: the words rise 28px and fade in one after another; pictures only fade.
      const enter = (
        trigger: Element | undefined,
        rise: Element[],
        still: Element[] = [],
        start = 'top 60%',
      ) => {
        if (!trigger) return
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger,
            start,
            toggleActions: 'play none none reverse',
            refreshPriority: -1,
          },
        })
        if (still.length)
          tl.fromTo(still, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' }, 0)
        tl.fromTo(
          rise,
          { y: 28, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1, ease: 'power2.out', stagger: 0.09 },
          0.1,
        )
      }
      // as soon as it shows at the bottom, so it is already coming in while "Take part" fades (no empty screen)
      enter(q(`.${s.pHead}`)[0], q(`.${s.pHead} > *`), [], 'top bottom')
      // each group: its name, then the portraits one after another
      q(`.${s.pGroup}`).forEach((g) =>
        enter(
          g,
          [...Array.from(g.children).slice(0, 1), ...g.querySelectorAll(`.${s.person}`)],
          [],
          'top 85%',
        ),
      )
      enter(q(`.${s.zhabtog}`)[0], q(`.${s.zText} > *`), q(`.${s.zFigure}`))
      enter(q(`.${s.faq}`)[0], [...q(`.${s.faqHead} > *`), ...q(`.${s.item}`)])
    },
    { scope: root },
  )

  return (
    <div ref={root} className={s.closing}>
      {SHOW_PEOPLE && <CalmPeople />}
      {SHOW_ZHABTOG && <CalmZhabtog />}
      <CalmFaq />
      {MAIN_FOOTER ? (
        // the main site's footer, unchanged: only its fade-in from cream becomes white here (CalmClosing.module.css)
        <div className={s.mainFooter}>
          <Footer />
        </div>
      ) : (
        <CalmFooter />
      )}
    </div>
  )
}

/**
 * "Woven by many hands": the GMCA leadership, from the main site, in the calm guidelines. The heading on the left
 * with the two co-chief executives beside it; the board below a hairline, five across. Square portraits on a warm
 * stone ground (the photos' white backdrops multiply into it), the name in Lora and the role under it.
 */
function CalmPeople() {
  // the calm page's words (feedback by section 12, "The Authority"), over the shared people content
  const a = calm.authority
  return (
    <section id="people" className={s.people} aria-labelledby="calm-people-title">
      <header className={s.pHead}>
        <p className={s.script}>{a.script}</p>
        <h2 id="calm-people-title" className={s.title}>
          {a.title.map((line, i) => (
            <span key={line}>
              {i > 0 && ' '}
              {line}
            </span>
          ))}
        </h2>
        <p className={s.kicker}>{a.chair}</p>
        {/* the body line, hidden for now (user, 17 Dec 2026); the copy stays in calm.authority.body */}
        <CalmButton
          href={calm.peopleCta.href}
          label={calm.peopleCta.label}
          variant="outline"
          className={`${s.oval} ${s.inkButton}`}
        />
      </header>
      {people.groups
        .filter((g) => SHOW_BOARD || g.id !== 'board')
        .map((g) => (
          <div key={g.id} className={s.pGroup} data-group={g.id}>
            {/* the two co-chief executives stand without a heading over them, as in the reference */}
            {g.id !== 'executive' && <h3 className={s.kicker}>{g.title.join(' ')}</h3>}
            <ul className={s.pGrid}>
              {people.members
                .filter((m) => m.group === g.id)
                .map((m) => {
                  const ex = a.executives[m.name]
                  return (
                    <li key={m.name} className={s.person}>
                      <div className={s.portrait}>
                        {m.portrait && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={m.portrait}
                            alt={
                              ex
                                ? `Portrait of ${m.name}, Co-Chief Executive Officer of the Gelephu Mindfulness City Authority.`
                                : `Portrait of ${m.name}`
                            }
                            loading="lazy"
                          />
                        )}
                      </div>
                      <p className={s.pName}>{m.name}</p>
                      <p className={s.pRole}>{ex?.role ?? m.role}</p>
                      {ex && (
                        <figure className={s.pQuote}>
                          <blockquote className={s.pQuoteText}>
                            <p>“{ex.quote}”</p>
                          </blockquote>
                          <figcaption className={s.pSource}>{ex.source}</figcaption>
                        </figure>
                      )}
                    </li>
                  )
                })}
            </ul>
          </div>
        ))}
    </section>
  )
}

/** Zhabtog & Pelsung volunteers: the photo on the left, still; the words and the call to join on the right. */
function CalmZhabtog() {
  return (
    <section id="zhabtog" className={s.zhabtog} aria-labelledby="calm-zhabtog-title">
      <figure className={s.zFigure}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.zPhoto} src={zhabtog.image.src} alt={zhabtog.image.alt} loading="lazy" />
        <figcaption className={s.credit}>{zhabtog.image.credit}</figcaption>
      </figure>
      <div className={s.zText}>
        <p className={s.script}>{zhabtog.script}</p>
        <h2 id="calm-zhabtog-title" className={s.title}>
          {zhabtog.title.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h2>
        <p className={s.kicker}>{zhabtog.place}</p>
        <blockquote className={s.quote}>
          <p className={s.quoteText}>“{zhabtog.quote}”</p>
        </blockquote>
        <CalmButton
          href={zhabtog.actions.primary.href}
          label={zhabtog.actions.primary.label}
          className={s.oval}
        />
      </div>
    </section>
  )
}

/** The FAQ: the heading held on the left while the numbered questions run on the right; one answer open at a time. */
function CalmFaq() {
  const [open, setOpen] = useState(0)
  return (
    <section id="faq" className={s.faq} aria-labelledby="calm-faq-title">
      <header className={s.faqHead}>
        <p className={s.script}>{faq.script}</p>
        <h2 id="calm-faq-title" className={s.title}>
          {faq.title.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h2>
      </header>
      <ol className={s.list}>
        {faq.items.map((item, i) => {
          const isOpen = open === i
          return (
            <li key={item.q} className={s.item} data-open={isOpen || undefined}>
              <h3 className={s.qWrap}>
                <button
                  type="button"
                  className={s.q}
                  aria-expanded={isOpen}
                  aria-controls={`calm-faq-a${i}`}
                  id={`calm-faq-q${i}`}
                  onClick={() => setOpen(isOpen ? -1 : i)}
                >
                  <span className={s.num}>{String(i + 1).padStart(2, '0')}</span>
                  <span className={s.qText}>{item.q}</span>
                  <span className={s.icon} aria-hidden />
                </button>
              </h3>
              <div
                className={s.a}
                id={`calm-faq-a${i}`}
                role="region"
                aria-labelledby={`calm-faq-q${i}`}
                inert={!isOpen}
              >
                <div className={s.aInner}>
                  <p className={s.answer}>{item.a}</p>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Social({ name }: { name: 'Facebook' | 'X' | 'Instagram' }) {
  const line = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const
  if (name === 'Facebook')
    return (
      <svg viewBox="0 0 24 24" {...line} aria-hidden>
        <path d="M14.5 8.5H16V5.5h-2a3.5 3.5 0 0 0-3.5 3.5v2H8.5v3h2v6h3v-6h2l.5-3h-2.5V9.5a1 1 0 0 1 1-1z" />
      </svg>
    )
  if (name === 'X')
    return (
      <svg viewBox="0 0 24 24" {...line} aria-hidden>
        <path d="M5 5l14 14M19 5l-14 14" />
      </svg>
    )
  return (
    <svg viewBox="0 0 24 24" {...line} aria-hidden>
      <rect x="4.5" y="4.5" width="15" height="15" rx="4.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M16.6 7.4h.01" />
    </svg>
  )
}

/** The calm footer, in the style FOOTER_STYLE picks (also used by /invest). */
export function CalmFooter() {
  return FOOTER_STYLE === 'mist' ? <MistFooter /> : <MountainFooter />
}

/* The working demo's drifting clouds (feedback by section 14): five soft banks crossing the open band between the
   links and the wordmark, each breathing between two strengths. Numbers as in the demo. */
const MIST_CLOUDS = [
  { top: 50, width: 38, o: [0.38, 0.68], drift: 24, breathe: 7, delay: [0, 0] },
  { top: 54, width: 51, o: [0.47, 0.74], drift: 30, breathe: 8.5, delay: [-29, -2] },
  { top: 58, width: 64, o: [0.55, 0.8], drift: 36, breathe: 10, delay: [-22, -4] },
  { top: 62, width: 49, o: [0.38, 0.68], drift: 42, breathe: 11.5, delay: [-3, -6] },
  { top: 66, width: 62, o: [0.47, 0.74], drift: 48, breathe: 13, delay: [-20, -8] },
]

/* The demo's flock: nine small white birds crossing right to left together, each flapping at its own pace. Paths,
   sizes and timings as in the demo (in its 1440 × 900 frame). */
const FLOCK = [
  { s: 1.3, flap: 0.58, fb: 0, path: 'M1560 230 C1094 160 605 290 -140 110', dur: 34, begin: -3 },
  { s: 1.18, flap: 0.63, fb: -0.13, path: 'M1594 222 C1094 152 605 282 -106 102', dur: 35.6, begin: -3.35 },
  { s: 1.06, flap: 0.68, fb: -0.26, path: 'M1618 250 C1094 180 605 310 -82 130', dur: 37.2, begin: -3.7 },
  { s: 0.94, flap: 0.73, fb: -0.39, path: 'M1646 208 C1094 138 605 268 -54 88', dur: 38.8, begin: -4.05 },
  { s: 1.3, flap: 0.78, fb: -0.52, path: 'M1670 234 C1094 164 605 294 -30 114', dur: 34, begin: -4.4 },
  { s: 1.18, flap: 0.58, fb: -0.65, path: 'M1700 212 C1094 142 605 272 0 92', dur: 35.6, begin: -4.75 },
  { s: 1.06, flap: 0.63, fb: -0.78, path: 'M1722 242 C1094 172 605 302 22 122', dur: 37.2, begin: -5.1 },
  { s: 0.94, flap: 0.68, fb: -0.91, path: 'M1756 226 C1094 156 605 286 56 106', dur: 38.8, begin: -5.45 },
  { s: 1.3, flap: 0.73, fb: -1.04, path: 'M1786 216 C1094 146 605 276 86 96', dur: 34, begin: -5.8 },
]
const WING = 'M-7 0 Q-3.5 -1.5 0 0 Q3.5 -1.5 7 0'
const UP = 'M-7 -1 Q-4 -5 0 0 Q4 -5 7 -1'
const DOWN = 'M-7 2.5 Q-4 1 0 0 Q4 1 7 2.5'
const FLAP = [UP, WING, DOWN, WING, UP, UP, WING].join(';')

/**
 * The misty footer (feedback by section 14, 17 Dec 2026), after its working demo: the misty forest photo full bleed
 * under a golden tone; the line and address on the left with the four link columns at the top; a hairline row for
 * socials, language and the small links; drifting cloud in the open band, a white flock crossing; the city's name
 * along the bottom as a quiet wordmark, then the copyright row. Links and address as the live site's footer; text
 * at the calm footer's sizes (the user's ask). Its top edge melts out of the white page above.
 */
function MistFooter() {
  const root = useRef<HTMLElement>(null)
  const m = calm.mistFooter

  useGSAP(
    () => {
      const el = root.current
      if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const q = gsap.utils.selector(el)
      gsap.fromTo(
        q(`.${s.mLead} > *, .${s.mCols} > *, .${s.mRule}, .${s.mName} > *, .${s.mBottom}`),
        { y: 18, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.9,
          ease: 'power2.out',
          stagger: 0.07,
          scrollTrigger: {
            trigger: el,
            start: 'top 55%',
            toggleActions: 'play none none reverse',
            refreshPriority: -1,
          },
        },
      )
    },
    { scope: root },
  )

  return (
    <footer ref={root} className={s.mist} role="contentinfo" data-tone="dark">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.mPhoto} src={calm.footerScene} alt={m.alt} loading="lazy" />
      <div className={s.mClouds} aria-hidden>
        {MIST_CLOUDS.map((c, i) => (
          <i
            key={i}
            className={s.mCloud}
            style={
              {
                '--top': c.top / 100,
                width: `${c.width}%`,
                '--o1': c.o[0],
                '--o2': c.o[1],
                animationDuration: `${c.drift}s, ${c.breathe}s`,
                animationDelay: `${c.delay[0]}s, ${c.delay[1]}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <svg className={s.mBirds} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {FLOCK.map((b, i) => (
          <g key={i}>
            <g transform={`scale(${b.s})`}>
              <path
                d={WING}
                fill="none"
                stroke="rgba(255,255,255,.85)"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <animate
                  attributeName="d"
                  values={FLAP}
                  keyTimes="0;.18;.36;.54;.72;.9;1"
                  dur={`${b.flap}s`}
                  begin={`${b.fb}s`}
                  repeatCount="indefinite"
                />
              </path>
            </g>
            <animateMotion path={b.path} dur={`${b.dur}s`} begin={`${b.begin}s`} repeatCount="indefinite" />
          </g>
        ))}
      </svg>

      <div className={s.mTop}>
        <div className={s.mLead}>
          <p className={s.script}>{m.line}</p>
          <p className={s.mAddress}>{m.address}</p>
        </div>
        <nav className={s.mCols} aria-label="Footer">
          {footer.columns.map((col) => (
            <div key={col.title}>
              <h2 className={s.groupTitle}>{col.title}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href}>{l.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className={s.mRule}>
        <ul aria-label="Social">
          {footer.social.map((x) => (
            <li key={x.name}>
              <a href={x.href}>{x.name}</a>
            </li>
          ))}
        </ul>
        <ul aria-label="Language">
          {footer.languages.map((l) => (
            <li key={l.lang}>
              <a href={`?lang=${l.lang}`} lang={l.lang} aria-current={l.current ? 'true' : undefined}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <ul aria-label="Policies">
          {footer.legal.map((l) => (
            <li key={l.label}>
              <a href={l.href}>{l.label}</a>
            </li>
          ))}
        </ul>
      </div>

      {/* the GMC mark on top of the city's name (user, 17 Dec 2026, as on the earlier footer), back to the top */}
      <div className={s.mName}>
        <a className={s.fMark} href="#top" aria-label="Gelephu Mindfulness City, back to top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={header.logoOnLight} alt="" width={238} height={240} />
        </a>
        <p className={s.mWord} aria-hidden>
          {m.wordmark}
        </p>
      </div>
      <div className={s.mBottom}>
        <p>{footer.rights}</p>
        <p>{m.note}</p>
      </div>
    </footer>
  )
}

/** The footer picture: the misty forested hills over Gelephu's valley (the user's picture, 16 Dec 2026), and the line
 *  of the middle ridge, traced from it (in its own 2000 × 1125 pixels). Below the ridge the hills and the clouds
 *  lying on them stand in front of the card; the valley, the river and the sky go behind it. */
const SCENE = { src: calm.footerScene, w: 2000, h: 1125 }
const RIDGE =
  'M0,1125 L0,470 L60,462 L120,455 L180,460 L240,470 L300,462 L360,455 L430,450 L500,462 L560,470 L620,458 L680,445 L740,432 L800,425 L860,432 L920,445 L980,430 L1030,412 L1080,402 L1130,412 L1180,432 L1240,448 L1300,455 L1360,450 L1420,445 L1480,440 L1540,450 L1600,462 L1660,455 L1720,445 L1780,452 L1840,465 L1900,462 L1960,468 L2000,470 L2000,1125 Z'

/**
 * The footer, after the user's reference (16 Dec 2026): a white card with the faint contour map, set into a
 * landscape so that it stands behind the mountains. The picture is laid twice: whole behind the card, and in front of
 * it cut along the ridge, so the mountains and the fields rise over the card's lower part.
 * In the card, in the calm type levels: the four link groups; a hairline; the GMC mark on top of the city's name, the
 * place under it, and Connect (social, language, the oval call to action); the small print. Square corners, as every calm
 * card. Arriving, the card fades in, then its contents one after another (as in the user's recording).
 */
function MountainFooter() {
  const root = useRef<HTMLElement>(null)
  const topo = useRef<HTMLCanvasElement>(null)

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const draw = () => {
        const c = topo.current
        if (c) drawTopo(c, c.clientWidth, c.clientHeight)
      }
      draw()
      window.addEventListener('resize', draw)
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const q = gsap.utils.selector(el)
        gsap
          .timeline({
            scrollTrigger: {
              trigger: el,
              start: 'top 55%',
              toggleActions: 'play none none reverse',
              refreshPriority: -1,
            },
          })
          .fromTo(q(`.${s.fCard}`), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1, ease: 'power2.out' }, 0)
          .fromTo(
            q(`.${s.fMark}, .${s.group}, .${s.fRule}, .${s.fName} > *, .${s.connect} > *, .${s.small}`),
            { y: 18, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power2.out', stagger: 0.07 },
            0.35,
          )
      }
      return () => window.removeEventListener('resize', draw)
    },
    { scope: root },
  )

  const picture = (front: boolean) => (
    <svg
      className={front ? s.front : s.back}
      viewBox={`0 0 ${SCENE.w} ${SCENE.h}`}
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
    >
      {front && (
        <defs>
          <filter id="calm-ridge-soft" x="-5%" y="-10%" width="110%" height="120%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
          <mask id="calm-ridge" maskUnits="userSpaceOnUse" x="0" y="0" width={SCENE.w} height={SCENE.h}>
            <path d={RIDGE} fill="#fff" filter="url(#calm-ridge-soft)" />
          </mask>
        </defs>
      )}
      <image
        href={SCENE.src}
        width={SCENE.w}
        height={SCENE.h}
        preserveAspectRatio="none"
        mask={front ? 'url(#calm-ridge)' : undefined}
      />
    </svg>
  )

  return (
    <footer ref={root} className={s.footer} role="contentinfo">
      {picture(false)}

      <div className={s.fCard}>
        <canvas ref={topo} className={s.fTopo} aria-hidden />
        <div className={s.fTop}>
          <nav className={s.links} aria-label="Footer">
            {footer.columns.map((col) => (
              <div key={col.title} className={s.group}>
                <h2 className={s.groupTitle}>{col.title}</h2>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <a href={l.href}>{l.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <span className={s.fRule} aria-hidden />

        <div className={s.fBottom}>
          {/* the GMC mark on top of the city's name (the user's ask, 16 Dec 2026), the place under it */}
          <div className={s.fName}>
            <a className={s.fMark} href="#top" aria-label="Gelephu Mindfulness City, back to top">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={header.logoOnLight} alt="" width={238} height={240} />
            </a>
            <p className={s.wordmark} aria-hidden>
              {footer.wordmark.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
            <p className={s.script}>{footer.place}</p>
          </div>
          <div className={s.connect}>
            <h2 className={s.groupTitle}>{footer.connect}</h2>
            <ul className={s.social}>
              {footer.social.map((x) => (
                <li key={x.name}>
                  <a href={x.href} aria-label={`GMC on ${x.name}`}>
                    <Social name={x.name} />
                  </a>
                </li>
              ))}
            </ul>
            <ul className={s.langs} aria-label="Language">
              {footer.languages.map((l) => (
                <li key={l.lang}>
                  <a href={`?lang=${l.lang}`} lang={l.lang} aria-current={l.current ? 'true' : undefined}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <CalmButton href={footer.cta.href} label={footer.cta.label} className={s.oval} />
          </div>
        </div>

        <div className={s.small}>
          <ul className={s.legal}>
            {footer.legal.map((l) => (
              <li key={l.label}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
          <p>{footer.rights}</p>
        </div>
      </div>

      {picture(true)}
    </footer>
  )
}
