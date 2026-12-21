'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useState } from 'react'

import governorImg from '@/assets/menu/governor.png'
import kingImg from '@/assets/menu/king.png'

import { CalmButton } from '../calm/CalmButton'
import { ABOUT_TABS, PEOPLE } from './NavMenus'
import s from './PhoneAbout.module.css'
import { type PhoneMenuName, PhoneSheet } from './PhoneMenu'

/**
 * The desktop's About GMCA menu on phones and small tablets (user, 22 Dec 2026): the same tabs, words and portraits,
 * one under the other in the phone menu's sheet. As on the desktop, only the first tab has its content so far.
 */
export function PhoneAbout({
  menu,
  onPick,
}: {
  menu: PhoneMenuName | null
  onPick: (menu: PhoneMenuName) => void
}) {
  const [tab, setTab] = useState(0)
  const pathname = usePathname()
  // the people section is on the home page, which /calm also shows
  const home = pathname === '/' || pathname.startsWith('/calm') ? '' : '/'

  return (
    <PhoneSheet id="menu-phone-about" label="About GMCA" name="about" menu={menu} onPick={onPick}>
      <div className={s.tabs} role="tablist" aria-label="About GMCA">
        {ABOUT_TABS.map((label, i) => (
          <button
            key={label}
            id={`phone-about-tab-${i}`}
            type="button"
            role="tab"
            aria-selected={i === tab}
            aria-controls="phone-about-panel"
            onClick={(e) => {
              setTab(i)
              // a tab half off the screen comes in whole (only the row moves)
              const row = e.currentTarget.parentElement!
              row.scrollTo({ left: e.currentTarget.offsetLeft - 16, behavior: 'smooth' })
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        id="phone-about-panel"
        className={s.panel}
        role="tabpanel"
        aria-labelledby={`phone-about-tab-${tab}`}
      >
        {tab === 0 ? (
          <>
            <h2 className={s.title}>The Gelephu Mindfulness City Authority</h2>
            <p className={s.text}>
              (GMCA) is chaired by His Majesty King <strong>Jigme Khesar Namgyel Wangchuck</strong>, who
              serves as the highest authority and Chairman of its Board of Directors.
            </p>
            <Image
              className={s.king}
              src={kingImg}
              alt="His Majesty King Jigme Khesar Namgyel Wangchuck"
              sizes="300px"
            />
            <ul className={s.people}>
              <li>
                <Image src={governorImg} alt="" sizes="96px" />
                <div>
                  <h3>Dasho Dr. Lotay Tshering</h3>
                  <p className={s.role}>Governor</p>
                </div>
                <p className={s.text}>
                  Acts as the primary domestic authority responsible for local execution, compliance, internal
                  operations, and coordination with the Royal Government of Bhutan.
                </p>
              </li>
              {PEOPLE.map((person) => (
                <li key={person.name}>
                  <Image src={person.img} alt="" sizes="96px" />
                  <div>
                    <h3>{person.name}</h3>
                    <p className={s.role}>Co-Chief Executive Officer</p>
                  </div>
                  <p className={s.text}>{person.more}</p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2 className={s.title}>{ABOUT_TABS[tab]}</h2>
            <p className={s.text}>Details to come.</p>
          </>
        )}
      </div>

      <div className={s.foot}>
        <p>The Authority administers the Special Administrative Region</p>
        <CalmButton href={`${home}#people`} label="Learn more" />
      </div>
    </PhoneSheet>
  )
}
