// GMC-B overlay (16 Dec 2026): /calm uses the same top nav and menus as the home page, from the `final` build.
// GMC-V2's own CalmNav is replaced on every sync.
import { Header } from '@/components/gmcnav/Header'

import type { Motion } from './motion'

export function CalmNav(_props: { motion?: Motion }) {
  return <Header />
}
