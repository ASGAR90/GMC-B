'use client'

import { useEffect } from 'react'

import { watchHeaderSurface } from '@/lib/headerSurface'

/** Keeps html[data-nav] (glass over pictures, solid over flat colour) up to date as the page scrolls. */
export function HeaderSurface() {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>('header')
    if (!header) return
    return watchHeaderSurface(header)
  }, [])
  return null
}
