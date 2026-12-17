'use client'

import { useRef, useState } from 'react'

import { Footer } from '@/components/footer/Footer'
import { calm, faq, footer, header, people, zhabtog } from '@/content/home'
import { gsap, useGSAP } from '@/lib/gsap'

import { drawTopo } from '../intro/topo'
import s from './CalmClosing.module.css'
import { CalmOval } from './CalmOval'

/** The footer: the main site's own (true), or the calm one behind the mountains (false: the user's reference,
 *  16 Dec 2026, replacing the main site's footer the user had asked for earlier the same day). */
const MAIN_FOOTER = false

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
            // in place, over the last part of its rest (while its screen is still held), before it scrolls away
            scrollTrigger: {
              trigger: thread,
              // phones do not hold it (it is taller than their screen): there it fades once it has been read
              start: () => (narrow() ? 'bottom 60%' : 'bottom bottom+=280'),
              end: () => (narrow() ? 'bottom 25%' : 'bottom bottom'),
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
      enter(q(`.${s.pHead}`)[0], q(`.${s.pHead} > *`), [], 'top 85%')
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
  return (
    <section id="people" className={s.people} aria-labelledby="calm-people-title">
      <header className={s.pHead}>
        <p className={s.script}>{people.script}</p>
        <h2 id="calm-people-title" className={s.title}>
          {people.title.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h2>
        <p className={s.kicker}>{people.chair}</p>
        <p className={s.pBody}>{people.body}</p>
        <CalmOval href={calm.peopleCta.href} label={calm.peopleCta.label} className={s.oval} />
      </header>
      {people.groups
        .filter((g) => SHOW_BOARD || g.id !== 'board')
        .map((g) => (
          <div key={g.id} className={s.pGroup} data-group={g.id}>
            <h3 className={s.kicker}>{g.title.join(' ')}</h3>
            <ul className={s.pGrid}>
              {people.members
                .filter((m) => m.group === g.id)
                .map((m) => (
                  <li key={m.name} className={s.person}>
                    <div className={s.portrait}>
                      {m.portrait && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.portrait} alt={`Portrait of ${m.name}`} loading="lazy" />
                      )}
                    </div>
                    <p className={s.pName}>{m.name}</p>
                    <p className={s.pRole}>{m.role}</p>
                  </li>
                ))}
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
        <CalmOval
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
export function CalmFooter() {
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
            <CalmOval href={footer.cta.href} label={footer.cta.label} className={s.oval} />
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
