import { About } from '@/components/about/About'
import { Choice } from '@/components/choice/Choice'
import { ExplorePill } from '@/components/explore/ExplorePill'
import { Header } from '@/components/hero/Header'
import { Faq } from '@/components/faq/Faq'
import { Footer } from '@/components/footer/Footer'
import { Hero } from '@/components/hero/Hero'
import { Intro } from '@/components/intro/Intro'
import { MapOverlay } from '@/components/map/MapOverlay'
import { Invest } from '@/components/invest/Invest'
import { People } from '@/components/people/People'
import { Partners } from '@/components/partners/Partners'
import { Stories } from '@/components/stories/Stories'
import { Thread } from '@/components/thread/Thread'
import { Vision } from '@/components/vision/Vision'
import { Weave } from '@/components/weave/Weave'
import { Zhabtog } from '@/components/zhabtog/Zhabtog'
import { Welcome } from '@/components/welcome/Welcome'
import { features } from '@/lib/features'
import { readOutline } from '@/lib/outline'

/** Home: loader → hero → welcome → about. Copy and media live in src/content/home.ts. */
export default function Home() {
  const outline = readOutline()
  return (
    <>
      <Intro outline={outline} />
      <Header />
      <main>
        <Hero />
        <Welcome />
        {/* His Majesty's National Day address, right after the Welcome. */}
        <Vision />
        {/* Explore (scroll on into About) or Experience (open the 3D map), as a split screen. */}
        <Choice />
        {/* can be switched off in src/lib/features.ts */}
        {features.weave && <Weave />}
        <About outline={outline} />
        {/* About dissolves into the Investor numbers, which wait underneath it. */}
        <Invest />
        {/* Take part: the sectors block dissolves into it, waiting underneath. */}
        <Thread />
        <Stories outline={outline} />
        <People />
        <Partners />
        <Zhabtog />
        <Faq />
      </main>
      <Footer />
      <ExplorePill />
      <MapOverlay />
    </>
  )
}
