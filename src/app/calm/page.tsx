import type { Metadata } from 'next'

import { CalmAct2 } from '@/components/calm/CalmAct2'
import { CalmClosing } from '@/components/calm/CalmClosing'
import { CalmDeck } from '@/components/calm/CalmDeck'
import { CalmDistricts } from '@/components/calm/CalmDistricts'
import { CalmHero } from '@/components/calm/CalmHero'
import { CalmIntro } from '@/components/calm/CalmIntro'
import { CalmIntroCounter } from '@/components/calm/CalmIntroCounter'
import { CalmInvest } from '@/components/calm/CalmInvest'
import { CalmMasterplan } from '@/components/calm/CalmMasterplan'
import { CalmMark } from '@/components/calm/CalmMark'
import { CalmNav } from '@/components/calm/CalmNav'
import { CalmPillars } from '@/components/calm/CalmPillars'
import { CalmRivers } from '@/components/calm/CalmRivers'
import { CalmThread } from '@/components/calm/CalmThread'
import { CalmVision } from '@/components/calm/CalmVision'
import { CalmWelcome } from '@/components/calm/CalmWelcome'
import { MOTION, motionFrom } from '@/components/calm/motion'
import { Intro } from '@/components/intro/Intro'
import { readOutline } from '@/lib/outline'

export const metadata: Metadata = { title: 'Calm version' }

/** Which preloader opens the page: 'film' (the user's reference recording, 21 Dec 2026: three words, then the hero's
 *  film grows from the middle into its place), 'counter' (the burgundy counter from the user's artifact, same day) or
 *  'outline' (the first one: white, the GMC outline drawing itself). The other two are kept. */
const PRELOADER = 'film' as 'film' | 'counter' | 'outline'

/** The progress tracker (the GMC outline at the bottom middle): hidden 16 Dec 2026 at the user's request. Its
 *  code and styles stay in CalmMark; set this to true to bring it back. */
const SHOW_TRACKER = false

/** The OLD SECOND SECTION ("Gelephu Mindfulness City is a Special Administrative Region...", CalmWelcome.tsx):
 *  hidden 20 Dec 2026 at the user's request, since the ink river is the second section now. Its code, copy and
 *  pictures stay (motion v2 still uses it); set this to true to bring it back after the river. */
const SHOW_OLD_SECOND_SECTION = false

/** The second section's river flowing on behind the King's Vision: tried and switched off 20 Dec 2026 (user: the second
 *  section keeps its own ending, the river dissolving; the idea is to be used in another section later). Its code
 *  stays in CalmVision (`river`); true brings it back, only while the two sections follow each other. */
const RIVER_FLOWS_ON = false

/**
 * The calm version of the home page (local only for now), built section by section with the user.
 *   Preloader: three words, then the hero's film grows from the middle into its place (CalmIntro).
 *   Nav, hero, second section and the line mark: after the user's reference recording (15 Dec 2026):
 *     small type on the picture with no bar, the name alone in the hero, the next section rising over
 *     it with a clean edge, and the GMC outline at the bottom middle, tracing itself as you scroll.
 *   Vision: His Majesty's vision in the layout of the user's reference image, rising over the second section.
 *   Masterplan: two titles over a wide picture and a tall card that grows to fill the screen in terracotta.
 *   District map: the home page's sector map with the masterplan's six districts, dissolving in once the
 *     masterplan's card fills the screen.
 *
 * Two motion systems, switchable (components/calm/motion.ts: MOTION, or ?motion=v1 / ?motion=v2):
 *   v1: the page scrolls; everything above. v2: the stepped deck from the user's motion spec (17 Dec 2026).
 */
export default async function Calm({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const outline = readOutline()
  // The static build (the deployed site, see next.config.ts) cannot read the address: it has the default motion.
  const motion = process.env.NEXT_OUTPUT === 'export' ? MOTION : motionFrom((await searchParams).motion)
  return (
    <>
      {PRELOADER === 'outline' && <Intro outline={outline} exit="rise" motion={motion} />}
      {PRELOADER === 'counter' && <CalmIntroCounter motion={motion} />}
      {PRELOADER === 'film' && <CalmIntro motion={motion} outline={outline} />}
      <CalmNav motion={motion} />
      {motion === 'v2' ? (
        // Motion v2: the stepped deck. Only the sections converted so far (17 Dec 2026); the rest stay in v1 until
        // each is moved over.
        <CalmDeck>
          <CalmHero motion="v2" filmIntro={PRELOADER === 'film'} />
          <CalmWelcome motion="v2" />
          <CalmVision motion="v2" />
          <CalmPillars motion="v2" />
        </CalmDeck>
      ) : (
        <main data-motion="v1">
          <CalmHero filmIntro={PRELOADER === 'film'} />
          <CalmRivers flowsOn={RIVER_FLOWS_ON} />
          {SHOW_OLD_SECOND_SECTION && <CalmWelcome />}
          <CalmVision river={RIVER_FLOWS_ON} />
          <CalmPillars />
          <CalmAct2 />
          {/* The masterplan: its card grows into the sector map's terracotta; the sector map (the home page's About,
            stopping at the masterplan's six districts) then dissolves in on the same colour. */}
          <CalmMasterplan>
            <CalmDistricts outline={outline} />
          </CalmMasterplan>
          {/* The previous design's investor section (17 Dec 2026): the numbers rise over the districts' last
            screen, then the eight priority sectors. */}
          <CalmInvest>
            {/* "Your thread starts here" (16 Dec 2026), on the sectors' shared white ground with the contour map (no
                cream of its own since 17 Dec 2026: the sectors scroll away and it comes up on the same ground) */}
            <CalmThread />
            {/* The main site's last sections (Zhabtog volunteers, FAQ, footer) in the calm guidelines, on the same
                held ground: to be changed later (16 Dec 2026) */}
            <CalmClosing />
          </CalmInvest>
        </main>
      )}
      {SHOW_TRACKER && <CalmMark outline={outline} />}
    </>
  )
}
