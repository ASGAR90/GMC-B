'use client'

import { usePathname } from 'next/navigation'
import { type ReactNode, useEffect, useRef } from 'react'

import { CalmButton } from '../calm/CalmButton'
import s from './PhoneMenu.module.css'

/**
 * The main menu on phones and small tablets (user, 21 Dec 2026): a full-screen sheet under the nav instead of the
 * desktop drop-down, which only shrank there. The same entries as the desktop menu, its tabs and their links in one
 * list: first the ones with a place on the page, large, then the rest, small. The desktop menu's descriptions are
 * placeholder text, so they are left out. About GMCA is the other sheet (PhoneAbout), one tap away at the top
 * (user, 22 Dec 2026). PhoneMenu.module.css shows this one below 1024px and hides the other.
 */
const MAIN = [
  ['The Vision & Story', '#vision'],
  ['Progress', '#act-2'],
  ['Living Masterplan', '#masterplan'],
  ['Sectors', '#sectors'],
  ['Invest', '/invest'],
  ['Take Part', '#take-part'],
] as const

/** The ones still without a page or a section keep the desktop menu's own links. */
const MORE = [
  ['Architecture & typologies', '#architecture'],
  ['Royal addresses', '#royal'],
  ['Gallery & media kit', '#gallery'],
  ['Live & Work', '#live'],
  ['Visit', '#visit'],
  ['Enquiry', '#enquiry'],
  ['FAQ', '#faq'],
] as const

export type PhoneMenuName = 'menu' | 'about'

const SHEETS = [
  ['menu', 'Explore'],
  ['about', 'About GMCA'],
] as const

export function PhoneMenu({
  menu,
  onPick,
}: {
  menu: PhoneMenuName | null
  onPick: (menu: PhoneMenuName) => void
}) {
  const pathname = usePathname()
  // the sections are on the home page, which /calm also shows
  const home = pathname === '/' || pathname.startsWith('/calm') ? '' : '/'
  const to = (href: string) => (href.startsWith('#') ? home + href : href)

  return (
    <PhoneSheet id="menu-phone" label="Menu" name="menu" menu={menu} onPick={onPick}>
      <ul className={s.main}>
        {MAIN.map(([label, href]) => (
          <li key={label}>
            <a href={to(href)}>{label}</a>
          </li>
        ))}
      </ul>
      <ul className={s.more}>
        {MORE.map(([label, href]) => (
          <li key={label}>
            <a href={to(href)}>{label}</a>
          </li>
        ))}
      </ul>
      <div className={s.actions}>
        <CalmButton href="/invest" label="Invest in GMC" />
      </div>
    </PhoneSheet>
  )
}

/** A sheet under the nav, with Explore and About GMCA side by side at its head. */
export function PhoneSheet({
  id,
  label,
  name,
  menu,
  onPick,
  children,
}: {
  id: string
  label: string
  name: PhoneMenuName
  /** The one that is open. */
  menu: PhoneMenuName | null
  onPick: (menu: PhoneMenuName) => void
  children: ReactNode
}) {
  const sheet = useRef<HTMLDivElement>(null)
  const open = menu === name

  // Focus goes in with it, as in the desktop menu; hidden there, this does nothing.
  useEffect(() => {
    if (!open) return
    sheet.current?.scrollTo(0, 0)
    sheet.current?.focus({ preventScroll: true })
  }, [open])

  return (
    <div
      ref={sheet}
      id={id}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      inert={!open}
      data-open={open}
      // the other one is rolling down over this one
      data-covered={menu !== null && !open}
      data-lenis-prevent
      className={s.sheet}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={s.pattern} src="/menu/pattern.svg" alt="" loading="lazy" />
      <div className={s.heads}>
        {SHEETS.map(([which, text]) => (
          <button
            key={which}
            type="button"
            className={s.head}
            aria-pressed={which === name}
            onClick={() => onPick(which)}
          >
            {text}
          </button>
        ))}
      </div>
      {children}
    </div>
  )
}
