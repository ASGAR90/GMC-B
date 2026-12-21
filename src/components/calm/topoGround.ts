import { drawTopo } from '../intro/topo'

/**
 * The calm version's background pattern, placed the way the masterplan's burgundy has it (the user's rule, 20 Dec
 * 2026): the whole topo map once, centred on one screen, faded out before the edges, never zoomed in or cropped.
 * The canvas is absolute or sticky and one screen in size; it shows at about 0.5 opacity on white and cream.
 * Drawn again whenever its size changes. Returns the clean-up.
 */
export function holdTopo(canvas: HTMLCanvasElement | null, color?: string) {
  if (!canvas) return () => {}
  const draw = () => {
    // Its styles have not arrived yet: it would be measured at its own small default size and then shown stretched.
    if (getComputedStyle(canvas).position === 'static') return
    drawTopo(canvas, canvas.clientWidth, canvas.clientHeight, color)
  }
  const seen = new ResizeObserver(draw)
  seen.observe(canvas)
  // the browser can drop a canvas when it is short of graphics memory: draw it again when it gives it back
  canvas.addEventListener('contextrestored', draw)
  return () => {
    seen.disconnect()
    canvas.removeEventListener('contextrestored', draw)
  }
}
