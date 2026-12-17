import type { MouseEvent } from 'react'
import s from './CalmButton.module.css'

/**
 * The calm version's call-to-action button (user, 17 Dec 2026, after the hero's "Invest in GMC"): 8px corners,
 * Inter medium, one per action. Replaces the hand-drawn oval links across the page.
 *   tone "light" (on cream and white grounds): Kemar Maroon, the burgundy that leads (feedback by section).
 *   tone "dark" (over photos, film and the terracotta card): the hero's cream.
 *   variant "outline": the quieter second button beside a solid one.
 */
export function CalmButton({
  href,
  label,
  tone = 'light',
  variant = 'solid',
  className,
  onClick,
}: {
  href: string
  label: string
  tone?: 'light' | 'dark'
  variant?: 'solid' | 'outline'
  className?: string
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void
}) {
  return (
    <a
      className={`${s.button} ${className ?? ''}`}
      href={href}
      data-tone={tone}
      data-variant={variant}
      onClick={onClick}
    >
      {label}
    </a>
  )
}
