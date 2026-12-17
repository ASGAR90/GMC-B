import * as THREE from 'three'

/**
 * Bhutan's national flower, the Himalayan blue poppy (Meconopsis), for the calm "Your thread starts here" section:
 * four or five broad cupped petals, crinkled and translucent sky blue with fine fanned veins, a ring of golden
 * stamens around a green pistil. Flowers bloom open as they rise in, then drift, spin and tumble.
 * From the user's thread-section export (16 Dec 2026), unchanged apart from the renderer options (quality tier,
 * low-power GPU) so it follows the site's tiers like WelcomePoppy. No external models or textures.
 */

const TAU = Math.PI * 2

/** One petal: outward along +x from the base, cupping up (+y), crinkled across; u runs base to tip. */
function petalGeometry(seed: number) {
  const segU = 22,
    segV = 18
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  for (let i = 0; i <= segU; i++) {
    const u = i / segU
    for (let j = 0; j <= segV; j++) {
      const v = (j / segV) * 2 - 1
      const w = Math.sin(Math.PI * Math.pow(u, 0.72)) * (0.5 + 0.14 * u) // broad, rounded tip
      const across = v * w
      const cup = 0.42 * u * u
      const curl = -0.18 * v * v * u
      const crinkle =
        0.03 * Math.sin(v * 13 + u * 8 + seed) * u + 0.055 * Math.sin(v * 5.5 + seed * 2.3) * u * u * u
      pos.push(0.06 + u, cup + curl + crinkle, across)
      uv.push(u, (v + 1) / 2)
    }
  }
  const row = segV + 1
  for (let i = 0; i < segU; i++)
    for (let j = 0; j < segV; j++) {
      const a = i * row + j,
        b = a + row
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Petal colour: deep blue at the base to pale sky at the edge, with fine veins fanning out. */
function petalTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const x = c.getContext('2d')
  if (!x) throw new Error('2d canvas unavailable')
  const grad = x.createLinearGradient(0, 0, 256, 0)
  grad.addColorStop(0, '#1f4fa8')
  grad.addColorStop(0.25, '#3a86df')
  grad.addColorStop(0.75, '#64aef0')
  grad.addColorStop(1, '#9fd0ff')
  x.fillStyle = grad
  x.fillRect(0, 0, 256, 256)
  x.lineWidth = 1
  for (let i = 0; i < 46; i++) {
    const y0 = (i / 45) * 256
    x.strokeStyle = `rgba(${i % 3 ? '230,244,255' : '20,60,140'},${i % 3 ? 0.18 : 0.14})`
    x.beginPath()
    for (let px = 0; px <= 256; px += 8) {
      const f = Math.pow(px / 256, 0.6)
      const y = 128 + (y0 - 128) * f + Math.sin(px * 0.05 + i) * 1.5
      if (px) x.lineTo(px, y)
      else x.moveTo(px, y)
    }
    x.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

interface Flower {
  group: THREE.Group
  petals: THREE.Object3D[]
  home: THREE.Vector3
  spin: number
  tumble: THREE.Vector3
  rise: number
  phase: number
  delay: number
  scale: number
}

export function createPoppies(
  canvas: HTMLCanvasElement,
  opts: { count: number; reduced: boolean; maxDpr: number; antialias: boolean; size?: number },
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: opts.antialias,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, opts.maxDpr))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
  camera.position.set(0, 0, 20)

  scene.add(new THREE.HemisphereLight('#cfe6ff', '#2a2f55', 1.5))
  const key = new THREE.DirectionalLight('#fff1dc', 2.2)
  key.position.set(-4, 6, 8)
  scene.add(key)
  const rim = new THREE.DirectionalLight('#9ccfff', 1.4)
  rim.position.set(5, -2, -6)
  scene.add(rim)

  const petalMat = new THREE.MeshStandardMaterial({
    map: petalTexture(),
    side: THREE.DoubleSide,
    roughness: 0.55,
    metalness: 0,
    transparent: true,
    opacity: 0.94,
    emissive: '#16397a',
    emissiveIntensity: 0.18,
  })
  const petalGeos = [0, 1, 2, 3].map((s) => petalGeometry(s * 1.7))
  const stamenGeo = new THREE.SphereGeometry(0.035, 6, 5)
  const stamenMat = new THREE.MeshStandardMaterial({
    color: '#e3a12e',
    roughness: 0.6,
    emissive: '#6a3a00',
    emissiveIntensity: 0.25,
  })
  const filamentMat = new THREE.MeshStandardMaterial({ color: '#d9ecff', roughness: 0.7 })
  const filamentGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 4)
  const pistilGeo = new THREE.SphereGeometry(0.09, 14, 10)
  const pistilMat = new THREE.MeshStandardMaterial({ color: '#7d9a55', roughness: 0.6 })
  const stigmaGeo = new THREE.SphereGeometry(0.055, 12, 8)
  const stigmaMat = new THREE.MeshStandardMaterial({ color: '#f3edd2', roughness: 0.5 })
  const stemGeo = new THREE.CylinderGeometry(0.025, 0.035, 1.6, 6)
  const stemMat = new THREE.MeshStandardMaterial({ color: '#5c8a3d', roughness: 0.7 })

  const rnd = (a: number, b: number) => a + Math.random() * (b - a)
  const flowers: Flower[] = []
  const dummy = new THREE.Object3D()

  function makeFlower(i: number): Flower {
    const group = new THREE.Group()
    const n = Math.random() < 0.6 ? 4 : 5
    const petals: THREE.Object3D[] = []
    for (let k = 0; k < n; k++) {
      const pivot = new THREE.Object3D()
      pivot.rotation.y = (k / n) * TAU + rnd(-0.12, 0.12)
      const mesh = new THREE.Mesh(petalGeos[(i + k) % petalGeos.length], petalMat)
      mesh.scale.setScalar(rnd(0.92, 1.08))
      pivot.add(mesh)
      group.add(pivot)
      petals.push(mesh)
    }
    // stamens: a ring of anthers on fine pale filaments around the pistil
    const count = 54
    const anthers = new THREE.InstancedMesh(stamenGeo, stamenMat, count)
    const filaments = new THREE.InstancedMesh(filamentGeo, filamentMat, count)
    for (let s = 0; s < count; s++) {
      const a = (s / count) * TAU + rnd(-0.05, 0.05)
      const r = rnd(0.16, 0.26)
      const h = rnd(0.13, 0.2)
      dummy.position.set(Math.cos(a) * r, h, Math.sin(a) * r)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(rnd(0.8, 1.2))
      dummy.updateMatrix()
      anthers.setMatrixAt(s, dummy.matrix)
      dummy.position.set(Math.cos(a) * r * 0.55, h / 2, Math.sin(a) * r * 0.55)
      dummy.lookAt(Math.cos(a) * r, h, Math.sin(a) * r)
      dummy.rotateX(Math.PI / 2)
      dummy.scale.set(1, Math.hypot(r * 0.45, h / 2) * 2, 1)
      dummy.updateMatrix()
      filaments.setMatrixAt(s, dummy.matrix)
    }
    group.add(filaments, anthers)
    const pistil = new THREE.Mesh(pistilGeo, pistilMat)
    pistil.position.y = 0.1
    pistil.scale.set(1, 1.3, 1)
    const stigma = new THREE.Mesh(stigmaGeo, stigmaMat)
    stigma.position.y = 0.24
    const stem = new THREE.Mesh(stemGeo, stemMat)
    stem.position.y = -0.8
    stem.rotation.z = rnd(-0.15, 0.15)
    group.add(pistil, stigma, stem)
    scene.add(group)
    return {
      group,
      petals,
      home: new THREE.Vector3(),
      spin: rnd(0.08, 0.22) * (Math.random() < 0.5 ? -1 : 1),
      tumble: new THREE.Vector3(rnd(0.5, 1.1), rnd(0, TAU), rnd(-0.4, 0.4)),
      rise: rnd(0.12, 0.3),
      phase: rnd(0, TAU),
      delay: i * 0.12 + rnd(0, 0.2),
      // the calm version shows them smaller on its white ground (opts.size)
      scale: rnd(0.55, 1.15) * (opts.size ?? 1),
    }
  }
  for (let i = 0; i < opts.count; i++) flowers.push(makeFlower(i))

  let halfW = 8,
    halfH = 5
  /** Scatter homes over the view, mostly towards the edges so the cards in the middle stay readable. */
  function place() {
    flowers.forEach((f, i) => {
      const z = rnd(-6, 2)
      const scale = (camera.position.z - z) / camera.position.z
      // a few flowers all keep to the sides; a crowd lets every fourth drift across the middle
      // (17 Dec 2026, user: a few float under the cards too) with few flowers, every other one drifts behind the
      // glass cards, which sit in the right three fifths
      // (17 Dec 2026, user: no half flowers at the screen edge, none over the heading) a few all float in the
      // cards' part of the view, whole, drifting behind the glass cards and through the open space under Work
      const under = flowers.length < 8
      const edge = !under && (flowers.length < 8 || i % 4 !== 0)
      const side = i % 2 ? 1 : -1
      // a few keep to the outer edges, clear of the left-aligned heading and the cards
      // (pushed further out 17 Dec 2026: at 0.8 they sat over the heading, which starts at 0.84 of the half width)
      const out = flowers.length < 8 ? 0.95 : 0.55
      const x = under
        ? (((i + 0.5) / flowers.length) * 0.9 - 0.1 + rnd(-0.06, 0.06)) * halfW * scale
        : edge
          ? // whole flowers only, never cut by the screen edge (user, 17 Dec 2026): inset by about a bloom's width
            side * Math.min(rnd(out, 1) * halfW * scale, halfW * scale - 2.4 * f.scale - 0.6)
          : rnd(-0.9, 0.9) * halfW * scale
      f.home.set(x, rnd(-1, 1) * halfH * scale, z)
    })
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    halfH = camera.position.z * Math.tan((camera.fov * Math.PI) / 360)
    halfW = halfH * camera.aspect
    place()
  }
  resize()

  const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3)
  /** t: seconds since the section appeared. */
  function render(t: number) {
    for (const f of flowers) {
      const k = opts.reduced ? 1 : ease((t - f.delay) / 1.8) // rise in and bloom
      const span = halfH * 2.6
      // after arriving, a slow upward drift that wraps from top back to bottom
      const drift = opts.reduced ? 0 : Math.max(0, t - f.delay) * f.rise
      let y = f.home.y + drift
      y = ((((y + span / 2) % span) + span) % span) - span / 2
      y += (1 - k) * -halfH * 1.6
      const sway = opts.reduced ? 0 : Math.sin(t * 0.5 + f.phase) * 0.35
      f.group.position.set(f.home.x + sway, y, f.home.z)
      f.group.scale.setScalar(f.scale * (0.55 + 0.45 * k))
      f.group.rotation.set(
        f.tumble.x + (opts.reduced ? 0 : Math.sin(t * 0.3 + f.phase) * 0.25),
        f.tumble.y + (opts.reduced ? 0 : t * f.spin),
        f.tumble.z,
      )
      // petals open from an upright bud to a wide cup
      const open = 1.25 - 1.1 * k
      for (const p of f.petals) p.rotation.z = open + Math.sin(t * 1.3 + f.phase) * 0.02
    }
    renderer.render(scene, camera)
  }

  return {
    resize,
    render,
    dispose() {
      renderer.dispose()
      petalGeos.forEach((g) => g.dispose())
      ;[stamenGeo, filamentGeo, pistilGeo, stigmaGeo, stemGeo].forEach((g) => g.dispose())
      ;[petalMat, stamenMat, filamentMat, pistilMat, stigmaMat, stemMat].forEach((m) => m.dispose())
      petalMat.map?.dispose()
    },
  }
}
