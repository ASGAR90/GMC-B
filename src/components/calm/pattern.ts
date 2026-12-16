/**
 * The calm version's background pattern (16 Dec 2026, the user's dragon.svg): the Druk line drawing, one large
 * dragon in a section (or repeated in a staggered grid behind the preloader), in the same faint olive as the topo map it replaces, and faded out towards an ellipse edge
 * the same way. Same signature as intro/topo.ts's drawTopo, so the calm sections swap one call for the other.
 * The drawing (public/images/calm/dragon.svg, the user's file with coordinates rounded to 0.1) loads once; a
 * canvas asked to draw before it arrives is drawn again when it does.
 */

const SRC = '/images/calm/dragon.svg'
const VIEW = { w: 416, h: 290 }

let dragon: Path2D | null = null
let loading: Promise<Path2D | null> | null = null

function load() {
  loading ??= fetch(SRC)
    .then((r) => r.text())
    .then((svg) => {
      const d = /\sd="([^"]+)"/.exec(svg)?.[1]
      dragon = d ? new Path2D(d) : null
      return dragon
    })
    .catch(() => null)
  return loading
}

export function drawPattern(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  color = '75, 62, 45',
  layout: 'single' | 'repeat' = 'single',
) {
  if (!dragon) {
    void load().then((p) => {
      if (p && canvas.isConnected)
        drawPattern(canvas, canvas.clientWidth || width, canvas.clientHeight || height, color, layout)
    })
    return
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx || canvas.width < 1 || canvas.height < 1) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  // Sections draw it at half the preloader's strength: a whisper behind the content (16 Dec 2026).
  ctx.fillStyle = `rgba(${color}, ${layout === 'single' ? 0.1 : 0.2})`

  if (layout === 'single') {
    // Sections: one large dragon, centred on the box (the user, 16 Dec 2026: one pattern, never repeated).
    const w = Math.max(Math.min(width * 0.72, 1100), 320)
    const scale = w / VIEW.w
    ctx.save()
    ctx.translate((width - w) / 2, (height - VIEW.h * scale) / 2)
    ctx.scale(scale, scale)
    ctx.fill(dragon, 'evenodd')
    ctx.restore()
  } else {
    // The preloader: the dragon repeated in a staggered grid, rows offset by half a tile.
    const tileW = Math.max(Math.min(width * 0.4, 640), 280)
    const scale = tileW / VIEW.w
    const tileH = VIEW.h * scale
    const stepX = tileW * 1.22
    const stepY = tileH * 1.32
    const rows = Math.ceil(height / stepY) + 2
    const cols = Math.ceil(width / stepX) + 2
    const ox = (width - cols * stepX) / 2
    const oy = (height - rows * stepY) / 2
    for (let r = 0; r < rows; r++) {
      const shift = r % 2 ? stepX / 2 : 0
      for (let c = -1; c < cols; c++) {
        ctx.save()
        ctx.translate(ox + c * stepX + shift, oy + r * stepY)
        ctx.scale(scale, scale)
        ctx.fill(dragon, 'evenodd')
        ctx.restore()
      }
    }
  }

  // Fade out towards an ellipse edge, as the topo map did.
  const cx = width * 0.5
  const cy = height * 0.51
  // a wider ellipse than the topo map's, so the pattern covers more of the box
  const rx = Math.max(width * 0.5, 320)
  const ry = Math.max(height * 0.56, 260)
  ctx.save()
  ctx.globalCompositeOperation = 'destination-in'
  ctx.translate(cx, cy)
  ctx.scale(1, ry / rx)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
  g.addColorStop(0, 'rgba(0,0,0,1)')
  g.addColorStop(0.45, 'rgba(0,0,0,0.95)')
  g.addColorStop(0.8, 'rgba(0,0,0,0.35)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2)
  ctx.restore()
}
