// GMC-B overlay (16 Dec 2026): /calm uses the same top nav and menus as the home page, from the `final` build.
import { Header } from '@/components/gmcnav/Header'

import s from './CalmNav.module.css'
import type { Motion } from './motion'

/** The calm page's top nav. The wrapper adds no box (display: contents); it marks the page as the calm version
 *  so its accent lines are set in Lora Italic (CalmNav.module.css, .calm). */
export function CalmNav(_props: { motion?: Motion }) {
  return (
    <div className={s.calm}>
      <Header steady />
    </div>
  )
}
