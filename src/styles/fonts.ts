import localFont from 'next/font/local'
import { Inter } from 'next/font/google'

/**
 * The site uses three typefaces, all self-hosted by next/font (Inter is downloaded at build time and
 * served from our own origin, so there are no runtime requests to other hosts):
 *
 * - Lora: the titles (display headings). Variable weight 400–700 with italics.
 *   SIL Open Font License, free for commercial use (fonts/Lora-OFL.txt).
 * - Inter: navigation, body and description text, buttons and labels. Variable weight 100–900.
 *   SIL Open Font License, free for commercial use.
 * - Parisienne (Astigmatic): the accent lines ("Welcome to", "It began with", "About"), a script face.
 *   SIL Open Font License (fonts/Parisienne-OFL.txt).
 * - Baltime (Khurasan Studio), the script face before Parisienne, set up but not in use: to switch back,
 *   point --font-script in app/globals.css at var(--font-baltime). "100% free for personal use &
 *   commercial use" (fonts/Baltime-license.txt).
 *
 * Faces used before (Satoshi, Belleza, Centra No.2, Heldies, Outfit, JetBrains Mono, Jomolhari) are no
 * longer loaded; their files stay in fonts/ and the repo root.
 */
export const lora = localFont({
  src: [
    { path: './fonts/Lora-VariableFont_wght.woff2', weight: '400 700', style: 'normal' },
    { path: './fonts/Lora-Italic-VariableFont_wght.woff2', weight: '400 700', style: 'italic' },
  ],
  variable: '--font-lora',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
})

/**
 * Lora Italic on its own, as an upright family: the calm version (/calm) sets its accent lines in it in place of
 * Parisienne (user, 17 Dec 2026), so every rule that reads var(--font-script) turns italic without each one
 * needing font-style. Not preloaded, so it downloads only on pages that use it.
 */
export const loraItalic = localFont({
  src: './fonts/Lora-Italic-VariableFont_wght.woff2',
  weight: '400 700',
  style: 'normal',
  variable: '--font-lora-italic',
  display: 'swap',
  preload: false,
  fallback: ['Georgia', 'serif'],
})

export const baltime = localFont({
  src: './fonts/Baltime.woff2',
  weight: '400',
  variable: '--font-baltime',
  display: 'swap',
  fallback: ['cursive'],
})

export const parisienne = localFont({
  src: './fonts/Parisienne-Regular.woff2',
  weight: '400',
  variable: '--font-parisienne',
  display: 'swap',
  fallback: ['cursive'],
})

export const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const fontVariables = [
  lora.variable,
  loraItalic.variable,
  inter.variable,
  parisienne.variable,
  baltime.variable,
].join(' ')
