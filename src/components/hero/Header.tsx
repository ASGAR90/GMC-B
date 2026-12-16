import { footer, header } from '@/content/home'
import { readOutline } from '@/lib/outline'

import { HeaderAutoHide } from './HeaderAutoHide'
import { HeaderSurface } from './HeaderSurface'
import s from './Header.module.css'

/**
 * Nav icons, all drawn like the Industries (GMC outline) icon: the drawing fills its box edge to edge
 * (tight viewBox), every icon is the same height, and the line is a fixed 1.5px whatever the size.
 */
function Icon({ name }: { name: 'outline' | 'grid' | 'map' | 'mail' | 'search' }) {
  const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
  if (name === 'mail') {
    return (
      <svg viewBox="2.25 4.75 19.5 14.5" {...line} aria-hidden>
        <rect x="3" y="5.5" width="18" height="13" rx="1.5" />
        <path d="M3.5 6.5l8.5 6.5 8.5-6.5" />
      </svg>
    )
  }
  if (name === 'search') {
    return (
      <svg viewBox="3.75 3.75 17.5 17.5" {...line} aria-hidden>
        <circle cx="10.5" cy="10.5" r="6" />
        <path d="M15 15l5.5 5.5" />
      </svg>
    )
  }
  if (name === 'outline') {
    // The GMC boundary itself (assets/svg/gmc-outline.svg), drawn as a line icon.
    const outline = readOutline()
    return (
      <svg viewBox={outline.viewBox} {...line} aria-hidden>
        <path d={outline.boundary} />
      </svg>
    )
  }
  if (name === 'map') {
    return (
      <svg viewBox="2.25 2.75 19.5 18.5" {...line} aria-hidden>
        <path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z" />
        <path d="M9 3.5v14.5M15 6v14.5" />
      </svg>
    )
  }
  return (
    <svg viewBox="2.75 2.75 18.5 18.5" {...line} aria-hidden>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
    </svg>
  )
}

/** Both versions are in the page; the header's theme shows the white one on dark, the colour one on cream. */
function Logo() {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`${s.logo} ${s.logoLight}`} src={header.logo} alt="" width={240} height={240} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={`${s.logo} ${s.logoDark}`} src={header.logoOnLight} alt="" width={238} height={240} />
    </>
  )
}

/**
 * Options used by the calm version (/calm); the defaults keep the home page's header as it is.
 *   `hide`: hrefs of nav links to leave out (the calm version hides Search and Industries).
 *   `menu`: colour of the Menu block, the house yellow or terracotta red.
 *   `autoHide`: slide up out of view while scrolling down, back on any scroll up.
 *   `subtle`: a much lighter glass over pictures and video, and no line under the bar.
 */
export function Header({
  hide = [],
  menu = 'yellow',
  autoHide = false,
  subtle = false,
}: {
  hide?: string[]
  menu?: 'yellow' | 'terracotta'
  autoHide?: boolean
  subtle?: boolean
}) {
  const navLeft = header.navLeft.filter((item) => !hide.includes(item.href))
  const nav = header.nav.filter((item) => !hide.includes(item.href))
  return (
    <header
      className={[s.header, autoHide && s.autoHide, subtle && s.subtle].filter(Boolean).join(' ')}
      data-top={header.topRow}
    >
      <HeaderSurface />
      {autoHide && <HeaderAutoHide />}
      {/* Top row (wide screens): the Authority, its links and the language switch. It shows over the hero
          and slides up out of view once the hero has gone, leaving the main row. */}
      {header.topRow && (
      <div className={s.top}>
        <p className={s.authority}>
          {header.authority.short}
          {/* the full name drops on narrower screens, where the links need the room */}
          <span> · {header.authority.full}</span>
        </p>
        <nav className={s.utility} aria-label="Gelephu Mindfulness City Authority">
          <ul className={s.links}>
            {header.utility.map((item) => (
              <li key={item.label}>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
          </ul>
          <span className={s.dot} aria-hidden />
          <ul className={s.langs} aria-label="Language">
            {footer.languages.map((l) => (
              <li key={l.lang}>
                <a href={`?lang=${l.lang}`} lang={l.lang} aria-current={l.current ? 'true' : undefined}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      )}

      <div className={s.bar}>
        <nav className={s.navLeft} aria-label="Authority and search">
          <a className={`${s.cell} ${s.brand}`} href={header.brand.href} aria-label={header.brand.title}>
            {header.brand.label}
          </a>
          {navLeft.map((item) => (
            <a key={item.label} className={s.cell} href={item.href}>
              <span>{item.label}</span>
              <Icon name={item.icon} />
            </a>
          ))}
        </nav>

        <a className={s.lockup} href="#top" aria-label={header.logoLabel}>
          <Logo />
        </a>

        <nav className={s.nav} aria-label="Primary">
          {nav.map((item) => (
            <a key={item.label} className={s.cell} href={item.href}>
              <span>{item.label}</span>
              <Icon name={item.icon} />
            </a>
          ))}
          {/* Opens the site menu (menu panel not built yet). */}
          <button
            type="button"
            className={menu === 'terracotta' ? `${s.menu} ${s.menuTerracotta}` : s.menu}
            aria-label={header.menuLabel}
          >
            <span className={s.menuWord} aria-hidden>
              {header.menuLabel}
            </span>
            <span className={s.bars} aria-hidden>
              <span />
              <span />
            </span>
          </button>
        </nav>
      </div>
    </header>
  )
}
