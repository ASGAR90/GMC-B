import type { Metadata } from 'next'

import { CalmNav } from '@/components/calm/CalmNav'
import { InvestPage } from '@/components/investPage/InvestPage'

// GMC-B overlay (user, 17 Dec 2026): the investment detail page, reached from the thread section's Invest card.
export const metadata: Metadata = {
  title: 'Invest',
  description: 'The case for building your business here: 100% green power, Common Law, gateway to South Asia.',
}

export default function Invest() {
  return (
    <>
      <CalmNav />
      <InvestPage />
    </>
  )
}
