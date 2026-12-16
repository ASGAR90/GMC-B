import a2 from './CalmAct2.module.css'

/** The calm oval link (the open hand-drawn loop around the words), as in GMC City now, the sectors and the Vision. */
export function CalmOval({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <a className={`${a2.cta} ${className ?? ''}`} href={href}>
      <span className={a2.ctaInner}>
        <svg className={a2.loop} viewBox="0 0 280 100" fill="none" preserveAspectRatio="none" aria-hidden>
          <path
            d="M142 7 C62 11 5 31 7 58 C9 85 88 97 158 92 C228 87 277 64 274 43 C271 27 233 19 196 17"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span className={a2.ctaText}>{label}</span>
      </span>
    </a>
  )
}
