'use client'

import { useEffect } from 'react'

/**
 * Hide-on-scroll for the header (the calm version, from the reference recording): scrolling down past the
 * header's height slides it up out of view; any scroll back up brings it straight back; at the very top it
 * is always shown. Writes html[data-nav-hidden] for the header's CSS. Keyboard focus inside the header
 * always shows it (see Header.module.css).
 */
export function HeaderAutoHide() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>('header')
    const root = document.documentElement
    if (!header) return
    let last = window.scrollY
    let raf = 0
    const set = (hidden: boolean) => {
      const v = hidden ? '1' : '0'
      if (root.dataset.navHidden !== v) root.dataset.navHidden = v
    }
    const check = () => {
      raf = 0
      const y = window.scrollY
      const dy = y - last
      if (y <= header.offsetHeight) set(false)
      else if (dy > 2) set(true)
      else if (dy < -2) set(false)
      last = y
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    set(false)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      delete root.dataset.navHidden
    }
  }, [])
  return null
}
