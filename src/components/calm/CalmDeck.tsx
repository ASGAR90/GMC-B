'use client'

import { useLenis } from 'lenis/react'
import { useEffect, useRef, type ReactNode } from 'react'

import { useExperience } from '@/lib/store'

import s from './CalmDeck.module.css'
import { createDeck } from './steps/deck'

declare global {
  interface Window {
    /** For testing: jump to a state (with the transition, or at once), and read the current one. */
    nav?: { go: (n: number, instant?: boolean) => void; readonly state: number; readonly count: number }
  }
}

/**
 * The calm version's page as a deck of full-screen states (the user's motion system, 17 Dec 2026): it never
 * scrolls; one gesture plays one step (steps/deck.ts). Each child section whose root carries `data-layer` is one
 * layer. While the loader is up, everything is hidden (`intro` on <html>, taken off after 3.5 s at most) and
 * input is ignored; when the hero rises, its words get `on` and fade in.
 */
export function CalmDeck({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null)
  const lenis = useLenis()

  // No native scrolling while the deck is here (and Lenis held still, so nothing else moves the page).
  useEffect(() => {
    const html = document.documentElement
    const body = document.body
    const els = [html, body]
    els.forEach((el) => {
      el.style.height = '100%'
      el.style.overflow = 'hidden'
      el.style.overscrollBehavior = 'none'
    })
    window.scrollTo(0, 0)
    return () =>
      els.forEach((el) => {
        el.style.height = ''
        el.style.overflow = ''
        el.style.overscrollBehavior = ''
      })
  }, [])

  const phase = useExperience((st) => st.intro)
  useEffect(() => {
    if (!lenis) return
    lenis.stop()
    return () => lenis.start()
  }, [lenis, phase])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const html = document.documentElement
    const deck = createDeck(el, () => useExperience.getState().intro === 'done')
    window.nav = {
      go: (n, instant) => deck.go(n, instant),
      get state() {
        return deck.state
      },
      get count() {
        return deck.count
      },
    }

    // First load: hidden until the page is ready (the loader covers it meanwhile), at most 3.5 s; the hero's
    // words fade in as it rises.
    const hero = el.querySelector<HTMLElement>(':scope > [data-layer]')
    const reveal = () => {
      html.classList.remove('intro')
      hero?.classList.add('on')
    }
    let unsub = () => {}
    let failsafe: ReturnType<typeof setTimeout> | undefined
    if (useExperience.getState().intro === 'loading') {
      html.classList.add('intro')
      failsafe = setTimeout(() => html.classList.remove('intro'), 3500)
      unsub = useExperience.subscribe((st) => {
        if (st.intro !== 'loading') {
          reveal()
          unsub()
        }
      })
    } else reveal()

    return () => {
      unsub()
      clearTimeout(failsafe)
      html.classList.remove('intro')
      deck.destroy()
      delete window.nav
    }
  }, [])

  return (
    <main ref={root} className={s.deck} data-motion="v2">
      {children}
    </main>
  )
}
