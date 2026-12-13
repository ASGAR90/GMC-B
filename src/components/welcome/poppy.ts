import * as THREE from 'three'

// One Himalayan blue poppy (Meconopsis), Bhutan's national flower, for the Welcome section. Taken from the
// "Your thread starts here" handoff (thread-section.zip, poppies.ts), cut down to a single flower in the
// middle of its own small canvas: four or five broad cupped petals, crinkled and translucent sky blue with
// fine fanned veins, a ring of golden stamens around a green pistil. How far it has opened (`bloom`) comes
// from the scroll; only the slow spin and sway run on the clock.

const TAU = Math.PI * 2

/** One petal: outward along +x from the base, cupping up (+y), crinkled across; u runs base to tip. */
function petalGeometry(seed: number) {
  const segU = 22
  const segV = 18
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= segU; i++) {
    const u = i / segU
    for (let j = 0; j <= segV; j++) {
      const v = (j / segV) * 2 - 1
      const w = Math.sin(Math.PI * Math.pow(u, 0.72)) * (0.5 + 0.14 * u) // broad, rounded tip
      const across = v * w
      const cup = 0.42 * u * u
      const curl = -0.18 * v * v * u
      const crinkle = 0.03 * Math.sin(v * 13 + u * 8 + seed) * u + 0.055 * Math.sin(v * 5.5 + seed * 2.3) * u * u * u
      pos.push(0.06 + u, cup + curl + crinkle, across)
      uv.push(u, (v + 1) / 2)
    }
  }
  const row = segV + 1
  for (let i = 0; i < segU; i++)
    for (let j = 0; j < segV; j++) {
      const a = i * row + j
      const b = a + row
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
  const x = c.getContext('2d')!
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

export function createPoppy(canvas: HTMLCanvasElement, opts: { maxDpr: number; antialias: boolean }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: opts.antialias, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, opts.maxDpr))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100)
  camera.position.set(0, 0, 5.2) // close in, so the flower fills most of its box

  scene.add(new THREE.HemisphereLight('#cfe6ff', '#2a2f55', 1.5))
  const key = new THREE.DirectionalLight('#fff1dc', 2.2)
  key.position.set(-4, 6, 8)
  scene.add(key)
  const rim = new THREE.DirectionalLight('#9ccfff', 1.4)
  rim.position.set(5, -2, -6)
  scene.add(rim)

  const petalMap = petalTexture()
  const petalMat = new THREE.MeshStandardMaterial({
    map: petalMap,
    side: THREE.DoubleSide,
    roughness: 0.55,
    metalness: 0,
    transparent: true,
    opacity: 0.94,
    emissive: '#16397a',
    emissiveIntensity: 0.18,
  })
  const petalGeos = [0, 1, 2, 3, 4].map((s) => petalGeometry(s * 1.7))
  const stamenGeo = new THREE.SphereGeometry(0.035, 6, 5)
  const stamenMat = new THREE.MeshStandardMaterial({ color: '#e3a12e', roughness: 0.6, emissive: '#6a3a00', emissiveIntensity: 0.25 })
  const filamentMat = new THREE.MeshStandardMaterial({ color: '#d9ecff', roughness: 0.7 })
  const filamentGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 4)
  const pistilGeo = new THREE.SphereGeometry(0.09, 14, 10)
  const pistilMat = new THREE.MeshStandardMaterial({ color: '#7d9a55', roughness: 0.6 })
  const stigmaGeo = new THREE.SphereGeometry(0.055, 12, 8)
  const stigmaMat = new THREE.MeshStandardMaterial({ color: '#f3edd2', roughness: 0.5 })
  const stemGeo = new THREE.CylinderGeometry(0.025, 0.035, 1.6, 6)
  const stemMat = new THREE.MeshStandardMaterial({ color: '#5c8a3d', roughness: 0.7 })

  // Fixed values (not random), so the flower looks the same on every visit.
  const group = new THREE.Group()
  const petals: THREE.Object3D[] = []
  const n = 5
  const petalScale = [1.02, 0.95, 1.06, 0.98, 1.0]
  for (let k = 0; k < n; k++) {
    const pivot = new THREE.Object3D()
    pivot.rotation.y = (k / n) * TAU + Math.sin(k * 2.1) * 0.1
    const mesh = new THREE.Mesh(petalGeos[k], petalMat)
    mesh.scale.setScalar(petalScale[k]!)
    pivot.add(mesh)
    group.add(pivot)
    petals.push(mesh)
  }
  // stamens: a ring of anthers on fine pale filaments around the pistil
  const count = 54
  const anthers = new THREE.InstancedMesh(stamenGeo, stamenMat, count)
  const filaments = new THREE.InstancedMesh(filamentGeo, filamentMat, count)
  const dummy = new THREE.Object3D()
  for (let s = 0; s < count; s++) {
    const a = (s / count) * TAU + Math.sin(s * 7.3) * 0.05
    const r = 0.21 + Math.sin(s * 3.7) * 0.05
    const h = 0.165 + Math.sin(s * 5.1) * 0.035
    dummy.position.set(Math.cos(a) * r, h, Math.sin(a) * r)
    dummy.rotation.set(0, 0, 0)
    dummy.scale.setScalar(1 + Math.sin(s * 2.9) * 0.2)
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
  stem.rotation.z = 0.08
  group.add(pistil, stigma, stem)
  scene.add(group)

  function resize() {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  resize()

  /** t: seconds (idle motion). bloom: 0 = a closed bud, 1 = a wide open cup. turn: extra spin from the
   *  scroll (1 = half a turn), with a little rocking tied to it. still: no clock motion. */
  function render(t: number, bloom: number, turn: number, still: boolean) {
    const k = Math.min(1, Math.max(0, bloom))
    const m = still ? 0 : 1
    group.scale.setScalar(0.6 + 0.4 * k)
    // tilted towards the viewer so the open cup reads; it bobs and rocks on its own, and the scroll turns it
    const rock = Math.sin(turn * TAU) * 0.22
    group.rotation.set(
      0.75 + m * (Math.sin(t * 0.4) * 0.14 + rock),
      0.4 + m * t * 0.12 + turn * Math.PI,
      m * (Math.sin(t * 0.55 + 1) * 0.12 + Math.cos(turn * TAU * 0.7) * 0.1),
    )
    group.position.set(m * Math.sin(t * 0.5) * 0.08, 0.15 + m * Math.sin(t * 0.8) * 0.07, 0)
    // petals open from an upright bud to a wide cup
    const open = 1.25 - 1.1 * k
    for (let i = 0; i < petals.length; i++) petals[i]!.rotation.z = open + m * Math.sin(t * 1.3 + i) * 0.02
    renderer.render(scene, camera)
  }

  return {
    resize,
    render,
    dispose() {
      petalGeos.forEach((g) => g.dispose())
      ;[stamenGeo, filamentGeo, pistilGeo, stigmaGeo, stemGeo].forEach((g) => g.dispose())
      ;[petalMat, stamenMat, filamentMat, pistilMat, stigmaMat, stemMat].forEach((m) => m.dispose())
      anthers.dispose()
      filaments.dispose()
      petalMap.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
