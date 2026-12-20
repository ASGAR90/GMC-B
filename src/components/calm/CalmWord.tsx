import s from './CalmWelcome.module.css'

/** One word: its letters (for the colour wave; numbered from `from` across the statement for v2) inside an inner
 *  box (for the leaving), inside the piece. */
export function CalmWord({ text, from }: { text: string; from: number }) {
  return (
    <span className={`${s.piece} ${s.word}`} aria-hidden>
      <span className={s.inner}>
        {Array.from(text).map((c, k) => (
          <span key={k} className={s.ch} style={{ ['--c' as string]: from + k }}>
            {c}
          </span>
        ))}
      </span>
    </span>
  )
}
