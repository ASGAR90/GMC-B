/**
 * The phone map's highlight (user, 22 Dec 2026): one shape that slides from district to district. Each district's
 * corners are spread out to the same number of points, matched to the nearest ones of the next, so the shape in
 * between is always a clean one.
 */
type Point = [number, number]
const COUNT = 120

const parse = (points: string): Point[] =>
  points
    .trim()
    .split(/\s+/)
    .map((p) => p.split(',').map(Number) as Point)

/** The same outline as COUNT points, evenly spaced, always the same way round. */
function spread(points: string): Point[] {
  let ring = parse(points)
  const turn = ring.reduce((sum, [x, y], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length]!
    return sum + x * y2 - x2 * y
  }, 0)
  if (turn < 0) ring = ring.reverse()
  const sides = ring.map(([x, y], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length]!
    return Math.hypot(x2 - x, y2 - y)
  })
  const step = sides.reduce((a, b) => a + b, 0) / COUNT
  const out: Point[] = []
  let side = 0
  let passed = 0
  for (let k = 0; k < COUNT; k++) {
    const at = k * step
    while (side < ring.length - 1 && passed + sides[side]! < at) passed += sides[side++]!
    const t = sides[side] ? (at - passed) / sides[side]! : 0
    const [x, y] = ring[side]!
    const [x2, y2] = ring[(side + 1) % ring.length]!
    out.push([x + (x2 - x) * t, y + (y2 - y) * t])
  }
  return out
}

/** The way from one district's shape to another's: t from 0 to 1 gives the points in between. */
export function between(from: string, to: string): (t: number) => string {
  const a = spread(from)
  const b = spread(to)
  let shift = 0
  let least = Infinity
  for (let k = 0; k < COUNT; k++) {
    const far = a.reduce((sum, [x, y], i) => {
      const [x2, y2] = b[(i + k) % COUNT]!
      return sum + (x2 - x) ** 2 + (y2 - y) ** 2
    }, 0)
    if (far < least) {
      least = far
      shift = k
    }
  }
  return (t) => {
    if (t <= 0) return from
    if (t >= 1) return to
    return a
      .map(([x, y], i) => {
        const [x2, y2] = b[(i + shift) % COUNT]!
        return `${(x + (x2 - x) * t).toFixed(1)},${(y + (y2 - y) * t).toFixed(1)}`
      })
      .join(' ')
  }
}
