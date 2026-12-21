/** The places' names over their drawings, each with its little pointer: hidden for now (user, 20 Dec 2026). */
const SHOW_NAMES = false

/**
 * The ink river of the calm version's second section (CalmRivers.tsx): ported as it was from the user's own artifact
 * "GMC ink river section" (20 Dec 2026), so its drawing code is kept in plain JavaScript. Scrolling moves a wet brush
 * along the river on woven paper; five places of the masterplan rise beside it, a boat drifts downstream, the
 * clouds and the headline move on their own (CalmRivers).
 *
 * The same brush also paints the river's next stretch behind the King's Vision (CalmVision.tsx): give it a `course`
 * (its points in px) and its own `progress`; a stretch has no places or boat, and no thin start or end, since it
 * carries on from the one before.
 *
 * @param {object} parts see inkRiver.d.ts
 * @returns {() => void} stops it and takes its listeners away
 */
export function startInkRiver({ track, sec, cv, h, course, progress, width = 42, maxDpr = 2, onBuild, onPaint }) {
  const ctx = cv.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const sm = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }

  function catmull(P, steps) {
    const out = []
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)],
        p1 = P[i],
        p2 = P[i + 1],
        p3 = P[Math.min(P.length - 1, i + 2)]
      for (let s = 0; s < steps; s++) {
        const t = s / steps,
          t2 = t * t,
          t3 = t2 * t
        out.push(
          [0, 1].map(
            (k) =>
              0.5 *
              (2 * p1[k] +
                (-p0[k] + p2[k]) * t +
                (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
                (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3),
          ),
        )
      }
    }
    out.push(P[P.length - 1])
    return out
  }
  function resample(pts, N) {
    const c = [0]
    for (let i = 1; i < pts.length; i++)
      c.push(c[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const tot = c[c.length - 1],
      out = []
    let j = 1
    for (let i = 0; i < N; i++) {
      const dd = (tot * i) / (N - 1)
      while (j < c.length - 1 && c[j] < dd) j++
      const a = pts[j - 1],
        b = pts[j],
        u = (dd - c[j - 1]) / (c[j] - c[j - 1] || 1)
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u])
    }
    return out
  }

  let W,
    H,
    dpr,
    N = 1400,
    sp,
    nor,
    wid,
    room,
    S,
    M,
    mx,
    done = 0,
    raf = 0,
    maxX = -1e9

  function build() {
    seed = 11
    W = sec.clientWidth
    H = sec.clientHeight
    // (a very tall river stays under the browsers' limit for a canvas)
    dpr = Math.min(maxDpr, devicePixelRatio || 1, 16000 / H)
    cv.width = W * dpr
    cv.height = H * dpr
    const narrow = W < 760
    const C = narrow
      ? [
          [-0.1, 0.47],
          [0.3, 0.46],
          [0.62, 0.48],
          [0.74, 0.52],
          [0.62, 0.555],
          [0.3, 0.57],
          [0.2, 0.605],
          [0.32, 0.64],
          [0.6, 0.655],
          [0.85, 0.675],
          [1.1, 0.68],
        ]
      : [
          [-0.06, 0.535],
          [0.1, 0.522],
          [0.22, 0.525],
          [0.31, 0.54],
          [0.355, 0.563],
          [0.33, 0.588],
          [0.25, 0.601],
          [0.205, 0.623],
          [0.24, 0.65],
          [0.36, 0.667],
          [0.5, 0.673],
          [0.64, 0.685],
          [0.78, 0.702],
          [0.91, 0.71],
          [1.06, 0.705],
        ]
    sp = resample(catmull(course ? course(W, H) : C.map((p) => [p[0] * W, p[1] * H]), 50), N)
    nor = sp.map((p, i) => {
      const a = sp[Math.max(0, i - 3)],
        b = sp[Math.min(N - 1, i + 3)],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        l = Math.hypot(dx, dy) || 1
      return [-dy / l, dx / l]
    })
    const s = Math.max(0.5, Math.min(1.25, narrow ? W / 700 : W / 1440))
    // brush pressure: swells on the long runs, thins in the bends, tapers at the tail
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6]
    wid = sp.map((p, i) => {
      const t = i / (N - 1)
      let w =
        (course ? width : 7 + 40 * t ** 0.85) *
        (1 +
          0.3 * Math.sin(t * 13 + ph[0]) +
          0.18 * Math.sin(t * 37 + ph[1]) +
          0.1 * Math.sin(t * 83 + ph[2]))
      const a = sp[Math.max(0, i - 12)],
        b = sp[Math.min(N - 1, i + 12)],
        c = sp[i]
      let turn = Math.abs(Math.atan2(b[1] - c[1], b[0] - c[0]) - Math.atan2(c[1] - a[1], c[0] - a[0]))
      if (turn > Math.PI) turn = 2 * Math.PI - turn
      w *= 1 - Math.min(0.55, turn * 0.9)
      if (!course) {
        w *= 0.35 + 0.65 * sm(0, 0.05, t)
        w *= 1 - 0.85 * sm(0.94, 1, t)
      }
      return Math.max(2.5, w) * s
    })
    room = sp.map((_, i) => reach(i))
    onBuild?.(sp)

    S = document.createElement('canvas')
    S.width = cv.width
    S.height = cv.height
    const g = S.getContext('2d')
    g.scale(dpr, dpr)
    const edge = (k, amp) => {
      const a = rnd() * 6,
        b = rnd() * 6,
        c = rnd() * 6
      return (i) => {
        const t = i / (N - 1)
        return amp * (Math.sin(t * 40 + a) * 0.5 + Math.sin(t * 97 + b) * 0.3 + Math.sin(t * 230 + c) * 0.2)
      }
    }
    const poly = (scale, el, er) => {
      g.beginPath()
      for (let i = 0; i < N; i++) {
        const p = sp[i],
          q = nor[i],
          w = (wid[i] * scale) / 2 + el(i) * wid[i]
        if (i) g.lineTo(p[0] + q[0] * w, p[1] + q[1] * w)
        else g.moveTo(p[0] + q[0] * w, p[1] + q[1] * w)
      }
      for (let i = N - 1; i >= 0; i--) {
        const p = sp[i],
          q = nor[i],
          w = (wid[i] * scale) / 2 + er(i) * wid[i]
        g.lineTo(p[0] - q[0] * w, p[1] - q[1] * w)
      }
      g.closePath()
    }

    // 0. a pale bleed where water crept into the paper
    for (let k = 0; k < 2; k++) {
      poly(1.25 + k * 0.15, edge(k, 0.2), edge(k, 0.2))
      g.fillStyle = 'rgba(23,118,178,.05)'
      g.fill()
    }
    // 1. layered washes with wandering edges, darker pigment pooling at the rims
    poly(1, edge(0, 0.12), edge(0, 0.12))
    g.fillStyle = 'rgba(23,118,178,.5)'
    g.fill()
    for (let k = 0; k < 6; k++) {
      const sc = 0.8 + rnd() * 0.3
      poly(sc, edge(k, 0.14), edge(k, 0.14))
      g.fillStyle = `rgba(23,118,178,${0.17 + rnd() * 0.06})`
      g.fill()
      g.strokeStyle = 'rgba(10,70,120,.2)'
      g.lineWidth = 1.1
      g.stroke()
    }
    // 2. core of deeper pigment, off centre like a loaded brush
    for (let k = 0; k < 4; k++) {
      g.save()
      g.translate((rnd() - 0.5) * 3, (rnd() - 0.5) * 3)
      poly(0.45 + rnd() * 0.15, edge(k, 0.08), edge(k, 0.06))
      g.fillStyle = 'rgba(12,84,140,.2)'
      g.fill()
      g.restore()
    }
    // 3. bristle lines running with the flow
    for (let b = 0; b < 24; b++) {
      const u = (rnd() * 2 - 1) * 0.85,
        lw = (0.5 + rnd() * 1.1) * s,
        al = 0.12 + rnd() * 0.18
      g.strokeStyle = `rgba(8,66,110,${al})`
      g.lineWidth = lw
      let on = rnd() < 0.6
      g.beginPath()
      for (let i = 0; i < N; i += 2) {
        if (rnd() < 0.012) {
          on = !on
          if (on) g.moveTo(sp[i][0] + (nor[i][0] * u * wid[i]) / 2, sp[i][1] + (nor[i][1] * u * wid[i]) / 2)
        }
        if (!on) continue
        const p = sp[i],
          q = nor[i],
          o = (u * wid[i]) / 2
        g.lineTo(p[0] + q[0] * o, p[1] + q[1] * o)
      }
      g.stroke()
    }
    // 4. dry brush: paper showing through in streaks, more at the edges and where the brush ran thin
    g.globalCompositeOperation = 'destination-out'
    for (let k = 0; k < 1600; k++) {
      const i = Math.floor(rnd() * (N - 8)),
        t = i / (N - 1),
        p = sp[i],
        q = nor[i]
      const side = rnd() < 0.5 ? -1 : 1,
        u = side * rnd() ** 0.45,
        thin = wid[i] < 11 * s ? 1.6 : 1
      if (Math.abs(u) < 0.35 && rnd() < 0.8) continue
      const o = (u * wid[i]) / 2,
        len = (8 + rnd() * 50) * s,
        j = Math.min(N - 1, i + Math.round(len / 2))
      g.strokeStyle = `rgba(0,0,0,${(0.25 + rnd() * 0.55) * Math.min(1, thin * (t > 0.9 ? 1.5 : 1))})`
      g.lineWidth = (0.4 + rnd() * 1.3) * s
      g.beginPath()
      g.moveTo(p[0] + q[0] * o, p[1] + q[1] * o)
      for (let m = i + 2; m <= j; m += 2) {
        const pp = sp[m],
          qq = nor[m],
          oo = ((u + (m - i) * 0.0015 * side) * wid[m]) / 2
        g.lineTo(pp[0] + qq[0] * oo, pp[1] + qq[1] * oo)
      }
      g.stroke()
    }
    // 5. granulation and blooms: blotchy pigment density
    {
      const q = document.createElement('canvas'),
        qw = Math.ceil(W / 6),
        qh = Math.ceil(H / 6)
      q.width = qw
      q.height = qh
      const qg = q.getContext('2d'),
        im = qg.createImageData(qw, qh)
      for (let i = 0; i < im.data.length; i += 4) {
        im.data[i + 3] = 165 + rnd() * 90
      }
      qg.putImageData(im, 0, 0)
      g.globalCompositeOperation = 'destination-in'
      g.imageSmoothingEnabled = true
      g.drawImage(q, 0, 0, W, H)
      const f = document.createElement('canvas'),
        fw = Math.ceil(W / 1.5),
        fh = Math.ceil(H / 1.5)
      f.width = fw
      f.height = fh
      const fg = f.getContext('2d'),
        fm = fg.createImageData(fw, fh)
      for (let i = 0; i < fm.data.length; i += 4) {
        fm.data[i + 3] = rnd() < 0.88 ? 255 : 140 + rnd() * 90
      }
      fg.putImageData(fm, 0, 0)
      g.drawImage(f, 0, 0, W, H)
    }
    // 5b. pigment pooled in blots where the brush paused
    g.globalCompositeOperation = 'source-over'
    for (const t of narrow ? [0.22, 0.5, 0.71] : [0.2, 0.42, 0.62, 0.75, 0.9]) {
      const i = Math.round(t * (N - 1)),
        p = sp[i],
        q = nor[i]
      for (let k = 0; k < 4; k++) {
        const o = (rnd() - 0.5) * wid[i] * 0.6,
          // along the flow (the first river runs level there, so it keeps its plain sideways scatter)
          along = (rnd() - 0.5) * wid[i] * 2.5,
          x = p[0] + q[0] * o + along * (course ? q[1] : 1),
          y = p[1] + q[1] * o - along * (course ? q[0] : 0),
          r = wid[i] * (0.3 + rnd() * 0.4)
        const gr = g.createRadialGradient(x, y, 0, x, y, r)
        gr.addColorStop(0, 'rgba(14,90,150,.28)')
        gr.addColorStop(0.7, 'rgba(14,90,150,.12)')
        gr.addColorStop(1, 'rgba(14,90,150,0)')
        g.fillStyle = gr
        g.beginPath()
        g.ellipse(x, y, r * 1.6, r * 0.7, Math.atan2(-q[0], q[1]), 0, 6.28)
        g.fill()
      }
    }
    // 6. splatter flicked off the brush at a few places
    g.globalCompositeOperation = 'source-over'
    for (const t of narrow ? [0.08, 0.47, 0.83] : [0.08, 0.3, 0.55, 0.8, 0.93]) {
      const i = Math.round(t * (N - 1)),
        p = sp[i],
        q = nor[i]
      for (let k = 0; k < 26; k++) {
        const side = rnd() < 0.5 ? -1 : 1,
          o = side * (wid[i] / 2 + (3 + rnd() ** 2 * 34) * s),
          along = (rnd() - 0.5) * 60 * s
        const tx = -q[1],
          ty = q[0],
          x = p[0] + q[0] * o + tx * along,
          y = p[1] + q[1] * o + ty * along,
          r = (0.4 + rnd() ** 3 * 2.6) * s
        g.fillStyle = `rgba(16,92,150,${0.35 + rnd() * 0.45})`
        g.beginPath()
        g.ellipse(x, y, r, r * (0.7 + rnd() * 0.3), rnd() * 3, 0, 6.28)
        g.fill()
      }
    }
    if (!course) buildStops(narrow, s)
    M = document.createElement('canvas')
    // The mask is all soft dabs, so half a pixel per pixel is plenty: a sixteenth of the memory at 2x, which a river
    // several screens tall needs (short of memory, the browser stops painting other layers).
    M.width = Math.ceil(W / 2)
    M.height = Math.ceil(H / 2)
    mx = M.getContext('2d')
    mx.scale(M.width / W, M.height / H)
  }

  // story stops along the river, north to south as the masterplan runs
  const INK = '29,39,51'
  const STOPS = [
    { x: 0.09, r: [0, 0.3], ht: 64, name: 'North Foothills', draw: foothills },
    { x: 0.26, r: [0, 0.3], ht: 94, name: 'Mindfulness and Spiritual Quarter', draw: chorten },
    { x: 0.47, r: [0.5, 1], ht: 94, name: 'Civic Spine and Centre', draw: dzong },
    { x: 0.66, r: [0.5, 1], ht: 42, name: 'East Agritech Paddies', draw: paddies },
    { x: 0.86, r: [0.5, 1], ht: 100, sc: 1.3, name: 'South Gate and Airport', draw: airport },
  ]
  function fillA(g, a) {
    g.fillStyle = `rgba(${INK},${a})`
  }
  function foothills(g) {
    const hill = (x0, x1, ht, pw) => {
      g.beginPath()
      g.moveTo(x0, 0)
      for (let x = x0; x <= x1; x += 2) {
        g.lineTo(x, -ht * Math.sin((Math.PI * (x - x0)) / (x1 - x0)) ** pw)
      }
      g.closePath()
      g.fill()
    }
    fillA(g, 0.28)
    hill(-95, 90, 62, 1.3)
    fillA(g, 0.55)
    hill(-80, 55, 34, 1)
    fillA(g, 0.9)
    for (const [x, hh] of [
      [-52, 22],
      [-41, 30],
      [-30, 26],
      [-14, 34],
      [0, 24],
      [14, 28],
      [30, 20],
    ]) {
      const y = -34 * Math.sin((Math.PI * (x + 80)) / 135) + 2
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x - 5, y - hh * 0.45, x, y - hh)
      g.quadraticCurveTo(x + 5, y - hh * 0.45, x, y)
      g.fill()
    }
  }
  function chorten(g) {
    fillA(g, 0.9)
    g.fillRect(-26, -12, 52, 12)
    g.fillRect(-21, -20, 42, 8)
    g.beginPath()
    g.ellipse(0, -20, 18, 17, 0, Math.PI, 2 * Math.PI)
    g.fill()
    g.fillRect(-6, -44, 12, 8)
    g.beginPath()
    g.moveTo(-5, -44)
    g.lineTo(-1.6, -74)
    g.lineTo(1.6, -74)
    g.lineTo(5, -44)
    g.fill()
    g.beginPath()
    g.arc(0, -78, 2.6, 0, 6.28)
    g.fill()
    g.globalCompositeOperation = 'destination-out'
    g.strokeStyle = '#000'
    g.lineWidth = 0.9
    for (let y = -48; y > -72; y -= 4.5) {
      g.beginPath()
      g.moveTo(-5, y)
      g.lineTo(5, y)
      g.stroke()
    }
    g.globalCompositeOperation = 'source-over'
    for (const x of [-46, -38, 40, 48, 56]) {
      const top = -88 - ((x * 7) % 9)
      g.strokeStyle = `rgba(${INK},.85)`
      g.lineWidth = 1.1
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x, top)
      g.stroke()
      fillA(g, 0.3)
      g.beginPath()
      g.moveTo(x, top + 3)
      g.lineTo(x + 5.5, top + 5)
      g.lineTo(x + 5, top + 46)
      g.lineTo(x, top + 44)
      g.fill()
    }
  }
  function dzong(g) {
    fillA(g, 0.9)
    g.beginPath()
    g.moveTo(-70, 0)
    g.lineTo(-65, -32)
    g.lineTo(65, -32)
    g.lineTo(70, 0)
    g.fill()
    g.beginPath()
    g.moveTo(-77, -31)
    g.lineTo(77, -31)
    g.lineTo(69, -39)
    g.lineTo(-69, -39)
    g.fill()
    g.beginPath()
    g.moveTo(-18, -38)
    g.lineTo(-16, -68)
    g.lineTo(16, -68)
    g.lineTo(18, -38)
    g.fill()
    g.beginPath()
    g.moveTo(-27, -67)
    g.lineTo(27, -67)
    g.lineTo(20, -76)
    g.lineTo(-20, -76)
    g.fill()
    g.beginPath()
    g.moveTo(-14, -75)
    g.lineTo(14, -75)
    g.lineTo(8, -83)
    g.lineTo(-8, -83)
    g.fill()
    g.beginPath()
    g.moveTo(-2.5, -83)
    g.lineTo(0, -93)
    g.lineTo(2.5, -83)
    g.fill()
    g.fillStyle = 'rgba(137,40,60,.95)'
    g.fillRect(-64.5, -31, 129, 3.2)
    g.fillRect(-16, -66, 32, 3)
    g.globalCompositeOperation = 'destination-out'
    g.fillStyle = '#000'
    for (let x = -58; x <= 58; x += 9) {
      if (Math.abs(x) < 20) continue
      g.fillRect(x - 1.6, -24, 3.2, 4.5)
      g.fillRect(x - 1.6, -14, 3.2, 4.5)
    }
    for (let x = -10; x <= 10; x += 6.5) g.fillRect(x - 1.5, -58, 3, 4)
  }
  function paddies(g) {
    for (let j = 0; j < 4; j++) {
      const y = -j * 9,
        a = -84 + j * 9,
        b = 84 - j * 12
      fillA(g, 0.14)
      g.beginPath()
      g.moveTo(a, y)
      g.quadraticCurveTo(0, y - 10, b, y)
      g.lineTo(b - 6, y - 9)
      g.quadraticCurveTo(0, y - 19, a + 6, y - 9)
      g.fill()
      g.strokeStyle = `rgba(${INK},.8)`
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(a, y)
      g.quadraticCurveTo(0, y - 10, b, y)
      g.stroke()
      g.lineWidth = 1
      for (let x = a + 8; x < b - 8; x += 7) {
        const yy = y - 5 - 5 * (1 - ((x / (b - a)) * 2) ** 2)
        g.beginPath()
        g.moveTo(x - 2, yy - 5)
        g.lineTo(x, yy)
        g.lineTo(x + 2, yy - 5)
        g.stroke()
      }
    }
  }
  function airport(g) {
    // terminal: a run of folded pyramid roofs like the Gelephu airport render, with diamond glazing
    const peaks = [
      [-78, 20],
      [-60, 27],
      [-42, 22],
      [-24, 32],
      [-6, 26],
      [12, 34],
      [30, 25],
      [48, 30],
      [66, 21],
      [82, 16],
    ]
    fillA(g, 0.9)
    g.beginPath()
    g.moveTo(-90, 0)
    g.lineTo(-90, -8)
    peaks.forEach(([x, ht], i) => {
      const half = 11
      g.lineTo(x - half, -8 - (i ? 4 : 0))
      g.lineTo(x, -8 - ht)
      g.lineTo(x + half, -8 - (i < peaks.length - 1 ? 4 : 0))
    })
    g.lineTo(92, -8)
    g.lineTo(92, 0)
    g.closePath()
    g.fill()
    fillA(g, 0.35)
    peaks.forEach(([x, ht]) => {
      g.beginPath()
      g.moveTo(x, -8 - ht)
      g.lineTo(x + 11, -12)
      g.lineTo(x + 4, -12)
      g.closePath()
      g.fill()
    })
    g.globalCompositeOperation = 'destination-out'
    g.fillStyle = '#000'
    peaks.forEach(([x, ht]) => {
      const cy = -8 - ht * 0.38,
        r = ht * 0.2
      g.beginPath()
      g.moveTo(x, cy - r)
      g.lineTo(x + r * 0.8, cy)
      g.lineTo(x, cy + r)
      g.lineTo(x - r * 0.8, cy)
      g.closePath()
      g.fill()
    })
    for (let x = -86; x < 90; x += 4.5) g.fillRect(x, -6, 2, 4)
    g.globalCompositeOperation = 'source-over'
    // control tower
    fillA(g, 0.9)
    g.fillRect(-101, -50, 6, 50)
    g.beginPath()
    g.moveTo(-108, -61)
    g.lineTo(-88, -61)
    g.lineTo(-91, -50)
    g.lineTo(-105, -50)
    g.closePath()
    g.fill()
    g.fillRect(-104, -65, 12, 4)
    g.fillRect(-98.6, -72, 1.2, 7)
    g.globalCompositeOperation = 'destination-out'
    g.fillRect(-105, -58, 14, 3.2)
    g.globalCompositeOperation = 'source-over'
    // airliner climbing away
    g.save()
    g.translate(40, -80)
    g.rotate(-0.32)
    fillA(g, 0.9)
    g.beginPath()
    g.moveTo(-26, -1.6)
    g.lineTo(18, -2.6)
    g.quadraticCurveTo(27, -2, 28, 0)
    g.quadraticCurveTo(27, 2, 18, 2.6)
    g.lineTo(-24, 2)
    g.closePath()
    g.fill()
    g.beginPath()
    g.moveTo(2, 1.5)
    g.lineTo(-9, 15)
    g.lineTo(-5, 15)
    g.lineTo(9, 1.8)
    g.fill()
    g.beginPath()
    g.moveTo(2, -1.5)
    g.lineTo(-6, -9)
    g.lineTo(-3, -9)
    g.lineTo(8, -1.8)
    g.fill()
    g.beginPath()
    g.moveTo(-21, -1.6)
    g.lineTo(-28, -12)
    g.lineTo(-24, -12)
    g.lineTo(-15, -2)
    g.fill()
    g.beginPath()
    g.moveTo(-20, 1.6)
    g.lineTo(-27, 7)
    g.lineTo(-24, 7)
    g.lineTo(-16, 1.8)
    g.fill()
    g.beginPath()
    g.ellipse(-3, 8.5, 3.2, 1.5, 0, 0, 6.28)
    g.fill()
    g.restore()
  }
  function buildStops(narrow, s) {
    const k0 = (narrow ? 0.36 : 0.62) * Math.max(0.75, s)
    for (const o of STOPS) {
      const k = k0 * (o.sc || 1)
      const i0 = Math.floor(o.r[0] * (N - 1)),
        i1 = Math.floor(o.r[1] * (N - 1))
      let bi = i0,
        bd = 1e9
      for (let i = i0; i <= i1; i++) {
        const d = Math.abs(sp[i][0] - o.x * W)
        if (d < bd) {
          bd = d
          bi = i
        }
      }
      o.i = bi
      o.bx = sp[bi][0]
      o.by = sp[bi][1] - wid[bi] * 0.32
      o.k = k
      const c = document.createElement('canvas'),
        cw = Math.ceil(210 * k * dpr),
        ch = Math.ceil(120 * k * dpr)
      c.width = cw
      c.height = ch
      // draw the shape as a mask, then paint it in layered washes of the river's blue with darker rims
      const A = document.createElement('canvas')
      A.width = cw
      A.height = ch
      const ag = A.getContext('2d')
      ag.setTransform(k * dpr, 0, 0, k * dpr, 105 * k * dpr, 105 * k * dpr)
      o.draw(ag)
      ag.globalCompositeOperation = 'source-over'
      const T = document.createElement('canvas')
      T.width = cw
      T.height = ch
      const tg = T.getContext('2d')
      tg.drawImage(A, 0, 0)
      tg.globalCompositeOperation = 'source-in'
      tg.fillStyle = 'rgb(14,86,140)'
      tg.fillRect(0, 0, cw, ch)
      const g = c.getContext('2d')
      // a soft wash of bank under each place so it sits on the land beside the river
      g.save()
      g.translate(105 * k * dpr, 105 * k * dpr)
      g.scale(1, 0.13)
      const bg = g.createRadialGradient(0, 0, 0, 0, 0, 100 * k * dpr)
      bg.addColorStop(0, 'rgba(23,118,178,.2)')
      bg.addColorStop(0.6, 'rgba(23,118,178,.08)')
      bg.addColorStop(1, 'rgba(23,118,178,0)')
      g.fillStyle = bg
      g.beginPath()
      g.arc(0, 0, 100 * k * dpr, 0, 6.28)
      g.fill()
      g.restore()
      for (const [dx, dy, al] of [
        [0, 0, 0.62],
        [0.8, -0.6, 0.34],
        [-0.7, 0.5, 0.34],
      ]) {
        g.globalAlpha = al
        g.drawImage(T, dx * dpr, dy * dpr)
      }
      g.globalAlpha = 0.4
      g.globalCompositeOperation = 'destination-out'
      g.filter = `blur(${2 * dpr}px)`
      g.drawImage(A, 0, 0)
      g.filter = 'none'
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 0.18
      g.drawImage(T, 1.3 * dpr, 0.9 * dpr)
      g.globalAlpha = 1
      // the same paper grain runs through the ink
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalCompositeOperation = 'destination-in'
      const qw = Math.ceil(cw / 5),
        qh = Math.ceil(ch / 5),
        nz = new ImageData(qw, qh)
      for (let j = 3; j < nz.data.length; j += 4) nz.data[j] = 170 + rnd() * 85
      const q = document.createElement('canvas')
      q.width = qw
      q.height = qh
      q.getContext('2d').putImageData(nz, 0, 0)
      g.imageSmoothingEnabled = true
      g.drawImage(q, 0, 0, cw, ch)
      // the foot of each place dissolves into the river
      g.globalCompositeOperation = 'destination-out'
      const fy = 105 * k * dpr,
        fg = g.createLinearGradient(0, fy - 14 * k * dpr, 0, fy + 6 * k * dpr)
      fg.addColorStop(0, 'rgba(0,0,0,0)')
      fg.addColorStop(1, 'rgba(0,0,0,1)')
      g.fillStyle = fg
      g.fillRect(0, fy - 14 * k * dpr, cw, ch)
      g.globalCompositeOperation = 'source-over'
      o.c = c
    }
  }
  function drawStops(p) {
    // read as it draws: the page's styles may come in after this starts
    const family = getComputedStyle(h).fontFamily
    ctx.globalCompositeOperation = 'source-over'
    STOPS.forEach((o) => {
      const a = Math.min(1, Math.max(0, (p - o.i / (N - 1) + 0.01) / 0.06))
      if (!a) return
      const lift = (1 - a) * 8
      if (SHOW_NAMES && W >= 760) {
        const tx = o.bx * dpr,
          top = (o.by - o.ht * o.k - 5 + lift) * dpr
        ctx.globalAlpha = a * 0.8
        ctx.fillStyle = 'rgb(29,39,51)'
        ctx.strokeStyle = 'rgba(29,39,51,.5)'
        ctx.lineWidth = dpr
        ctx.beginPath()
        ctx.moveTo(tx, top)
        ctx.lineTo(tx, top - 15 * dpr)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(tx, top, 1.5 * dpr, 0, 6.28)
        ctx.fill()
        ctx.font = `italic ${11 * dpr}px ${family}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'alphabetic'
        ctx.fillText(o.name, tx, top - 19 * dpr)
      }
      ctx.globalAlpha = a * 0.92
      ctx.drawImage(o.c, (o.bx - 105 * o.k) * dpr, (o.by - 105 * o.k + lift) * dpr)
      ctx.globalAlpha = 1
    })
  }

  // a long slim canoe with a boatman in a conical hat standing at the stern, punting
  function drawBoat(p) {
    const narrow = W < 760,
      k = (narrow ? 0.5 : 0.78) * Math.min(1.2, Math.max(0.75, W / 1440))
    const r0 = Math.floor(0.55 * (N - 1)),
      p0 = 0.6,
      a = Math.min(1, Math.max(0, (p - p0) / 0.08))
    if (!a) return
    const drift = Math.min(1, Math.max(0, (p - p0) / (1 - p0)))
    const tx = (narrow ? 0.42 : 0.535) + drift * (narrow ? 0.14 : 0.08)
    let bi = r0,
      bd = 1e9
    for (let i = r0; i < N; i++) {
      const d = Math.abs(sp[i][0] - tx * W)
      if (d < bd) {
        bd = d
        bi = i
      }
    }
    const q = sp[bi],
      q2 = sp[Math.min(N - 1, bi + 6)],
      q1 = sp[Math.max(0, bi - 6)],
      ang = Math.atan2(q2[1] - q1[1], q2[0] - q1[0])
    const ink = 'rgb(36,42,50)'
    const figure = () => {
      ctx.fillStyle = ink
      ctx.strokeStyle = ink
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(-43, -9.5)
      ctx.lineTo(-38.5, -4.6)
      ctx.lineTo(36.5, -4.6)
      ctx.lineTo(41.5, -9.8)
      ctx.quadraticCurveTo(41.2, -4, 38.5, -1.4)
      ctx.quadraticCurveTo(0, 0.6, -38.5, -1.4)
      ctx.quadraticCurveTo(-41.6, -4, -43, -9.5)
      ctx.fill()
      ctx.lineWidth = 1.7
      ctx.beginPath()
      ctx.moveTo(24.6, -4.6)
      ctx.lineTo(25.2, -15.5)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(27.8, -4.6)
      ctx.lineTo(27.2, -15.5)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(24, -15.5)
      ctx.quadraticCurveTo(23.6, -22, 24.4, -26.6)
      ctx.lineTo(28.4, -26.6)
      ctx.quadraticCurveTo(29.2, -21, 28.6, -15.5)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.arc(26.4, -28.6, 1.7, 0, 6.28)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(22.2, -29.6)
      ctx.quadraticCurveTo(26.4, -30.6, 30.6, -29.6)
      ctx.lineTo(26.6, -33.6)
      ctx.closePath()
      ctx.fill()
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.moveTo(27.6, -25)
      ctx.quadraticCurveTo(29.6, -22.6, 29.4, -21.4)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(24.8, -25)
      ctx.quadraticCurveTo(23, -19.5, 22.6, -15.4)
      ctx.stroke()
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.moveTo(35, -27.5)
      ctx.lineTo(7, 1.5)
      ctx.stroke()
    }
    ctx.save()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.translate(q[0], q[1] + wid[bi] * 0.05)
    ctx.rotate(ang * 0.4)
    ctx.scale(k, k)
    // soft mirrored reflection, broken by faint lines of water
    ctx.save()
    ctx.globalAlpha = a * 0.2
    ctx.translate(0, -0.6)
    ctx.scale(1, -0.85)
    figure()
    ctx.restore()
    ctx.globalAlpha = a * 0.45
    ctx.strokeStyle = 'rgba(255,255,255,.85)'
    ctx.lineWidth = 0.8
    for (let y = 2; y < 30; y += 2.8) {
      ctx.beginPath()
      ctx.moveTo(-44, y)
      ctx.lineTo(44, y)
      ctx.stroke()
    }
    ctx.globalAlpha = a * 0.88
    figure()
    ctx.restore()
  }

  // How far the brush may reach at point i without uncovering a later run of the river beside it (the runs lie
  // close together around the bends).
  function reach(i) {
    let free = Infinity
    for (let j = i + 1, along = 0; j < N; j++) {
      along += Math.hypot(sp[j][0] - sp[j - 1][0], sp[j][1] - sp[j - 1][1])
      if (along < 90) continue
      free = Math.min(free, Math.hypot(sp[j][0] - sp[i][0], sp[j][1] - sp[i][1]) - wid[j] * 1.1)
    }
    return Math.max(wid[i] * 1.25 + 3, free)
  }

  // the brush moves along the river; each step paints soft dabs into the reveal mask
  function dabTo(n) {
    for (; done < n; done++) {
      const p = sp[done],
        r = Math.min(wid[done] * 1.1 + 40 * Math.min(1, W / 1000) + rnd() * 8, room[done])
      const x = p[0] + (rnd() - 0.5) * 4,
        y = p[1] + (rnd() - 0.5) * 4
      const gr = mx.createRadialGradient(x, y, r * 0.35, x, y, r)
      gr.addColorStop(0, 'rgba(0,0,0,.5)')
      gr.addColorStop(1, 'rgba(0,0,0,0)')
      mx.fillStyle = gr
      mx.beginPath()
      mx.arc(x, y, r, 0, 6.28)
      mx.fill()
      maxX = Math.max(maxX, p[0])
    }
  }
  function render(p) {
    const n = Math.round(p * (N - 1)) + 1
    dabTo(n)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, cv.width, cv.height)
    if (p >= 1) {
      ctx.drawImage(S, 0, 0)
    } else {
      ctx.drawImage(M, 0, 0, cv.width, cv.height)
      ctx.globalCompositeOperation = 'source-in'
      ctx.drawImage(S, 0, 0)
    }
    onPaint?.(p, sp[Math.min(N, n) - 1])
    if (course) return
    drawStops(p)
    drawBoat(p)
  }
  function reset() {
    mx.clearRect(0, 0, W, H)
    done = 0
    maxX = -1e9
    seed = 99
  }
  // scroll scrubs the brush: forward adds dabs, going back repaints the mask up to the new point
  let target = 0,
    cur = 0
  function scrollP() {
    if (progress) return Math.min(1, Math.max(0, progress()))
    const r = track.getBoundingClientRect(),
      // the white above the scene (CalmRivers.module.css) scrolls by first
      lead = parseFloat(getComputedStyle(track).paddingTop) || 0,
      span = r.height - lead - innerHeight,
      // on phones it starts while the section is still rising, so there is river under the words as it lands
      early = W < 760 ? innerHeight * 0.6 : 0
    // painted by the time the headline starts to leave (CalmRivers), then held whole
    return span > 0 ? Math.min(1, Math.max(0, (early - r.top - lead) / (span * 0.62 + early))) : 1
  }
  function draw(p) {
    const n = Math.round(p * (N - 1)) + 1
    if (n < done) {
      reset()
    }
    render(p)
  }
  function tick() {
    cur += (target - cur) * 0.12
    if (Math.abs(target - cur) < 0.0005) cur = target
    draw(cur)
    raf = cur !== target ? requestAnimationFrame(tick) : 0
  }
  function onScroll() {
    target = reduce ? 1 : scrollP()
    if (reduce) {
      cur = 1
      draw(1)
      return
    }
    if (!raf && cur !== target) raf = requestAnimationFrame(tick)
  }
  build()
  reset()
  target = cur = reduce ? 1 : scrollP()
  draw(cur)
  addEventListener('scroll', onScroll, { passive: true })
  let alive = true
  document.fonts?.ready.then(() => {
    if (alive) draw(cur)
  })
  let rt
  const rebuild = () => {
    clearTimeout(rt)
    rt = setTimeout(() => {
      // hidden at this size
      if (!sec.clientWidth) return
      if (Math.abs(sec.clientWidth - W) < 2 && Math.abs(sec.clientHeight - H) < 2) return
      cancelAnimationFrame(raf)
      raf = 0
      build()
      reset()
      draw(cur)
    }, 200)
  }
  const ro = new ResizeObserver(rebuild)
  ro.observe(sec)
  addEventListener('resize', rebuild)
  return () => {
    alive = false
    ro.disconnect()
    cancelAnimationFrame(raf)
    clearTimeout(rt)
    removeEventListener('scroll', onScroll)
    removeEventListener('resize', rebuild)
  }
}
