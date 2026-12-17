// ─────────────────────────────────────────────────────────────────────────────
// GMC Landmarks · the Bhutan miniature (the starting map), approved v7
// The Blender map (GMC_Bhutan_v7.blend) as exported by 5_scripts/web_export_v7.py into map/v7/:
//   map.glb    the land (Gelephu plate + Bhutan in clay, colour baked per vertex) and the 8 landmark models
//   trees.glb  three light tree stands, trees.bin where each stands ([x, y, z, yaw, scale, kind])
//   v7.json    the sun and the approved cameras
// 1 unit ≈ 1 km; three.js is Y-up, north = −Z. A landmark is chosen by clicking the model itself.
// Camera: { tx, ty, tz, az, el, dist, fov } with the landmark pages' convention
//   (camera = target + dist · (sin az · cos el, sin el, −cos az · cos el)).
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { createTiltShift } from './overview/tiltshift.js?v=x3c';
const D2R = Math.PI / 180;
/** bumped with each map export so browsers never mix old and new map files */
const V = "?v=x7";   // (data files)
/** experiment: the land reads LAND_K times bigger than the structures. map.glb and the ground are exported that way (web_export_v7.py, LAND_K=2);
 *  only the herd (herd.glb, not re-exported) is shrunk here */
const LAND_K = 2;
/** the clay table's far haze (also the fog colour) and the sky above it */
const HAZE = 0xbfc6c8, SKY_TOP = '#cdc7bb';

export async function createBhutanMap(host, { base = 'map/', onProgress = () => {} } = {}) {
  base += 'v7/';
  host.style.background = `linear-gradient(180deg, ${SKY_TOP} 0%, #${HAZE.toString(16)} 55%, #${HAZE.toString(16)} 100%)`;
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });   // (the scene's antialiasing is the composer target's own 4 samples; the canvas only ever receives the final full-screen pass)
  // phones and tablets get a lighter map: half-size ground image, fewer pixels, smaller shadow map, fewer detailed trees and grass tufts (?lite=1 / ?lite=0 forces it)
  const LITE = /[?&]lite=1/.test(location.search) || (!/[?&]lite=0/.test(location.search) && (matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 700));
  renderer.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.0;   // AgX: the Blender scene's own view transform
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;   // redrawn on demand: see shadowTick
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(HAZE, 200, 900);
  const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.05, 1600);

  // ── data ───────────────────────────────────────────────────────────────────
  let done = 0; const TOTAL = 9 + 14 + (LITE ? 2 : 9) + 4, tick = (v, w = 1) => { onProgress((done += w) / TOTAL); return v; };   // weighted by size (MB), so the loading fill does not race ahead of the big files
  /** a dropped connection (busy server, flaky network) is retried rather than ending the whole map */
  const retry = (fn, n = 4) => fn().catch(e => n > 1 ? new Promise(r => setTimeout(r, 400)).then(() => retry(fn, n - 1)) : Promise.reject(e));
  const get = (f, t) => retry(() => fetch(base + f + V).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r[t](); })).then(tick);
  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/'));
  const glb = (f, w = 1) => retry(() => new Promise((res, rej) => loader.load(base + f + V, res, undefined, rej))).then(v => tick(v, w));
  const baked = (f, w = 1) => retry(() => new Promise((res, rej) => new THREE.TextureLoader().load(base + f + V, res, undefined, rej))).then(t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LITE ? 4 : renderer.capabilities.getMaxAnisotropy(); t.needsUpdate = true; return tick(t, w); });
  const [meta, treeBuf, gltf, treeGltf, ground, groundFar, clayTex, herdGltf, waterTex, ...houseGltfs] = await Promise.all([get('v7.json', 'json'), get('trees.bin', 'arrayBuffer'), glb('map.glb', 14), tick(null),   /* the old tree stands, no longer used */
    baked(LITE ? 'ground_m.jpg' : 'ground.jpg', LITE ? 2 : 9), baked('ground_far.jpg'), baked('clay.jpg'), glb('herd.glb', 4), baked('water.png'), ...['bhutan_style_house', 'bhutan_building', 'bhutan_building_3'].map(n => glb('houses/' + n + '.glb'))]);
  waterTex.colorSpace = THREE.NoColorSpace;   // experiment_1: where the water is (R), from the plate's own river field; data, not colour

  // light: the Blender key sun (warm, from the west) + a soft sky fill
  const SUN_DIR = new THREE.Vector3(...meta.sun).normalize();
  const sun = new THREE.DirectionalLight(new THREE.Color(...meta.sunColor), 3.3);
  sun.castShadow = true; sun.shadow.mapSize.set(LITE ? 2048 : 4096, LITE ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xeef1f4, 0x8a8372, 1.35));

  // ── weather: a few clouds drift over the whole map on the wind; each lays a soft shadow (a disc per cloud, where the Blender sun
  //    would put it) on the land and the trees, and the near trees sway ──
  const sway = { value: 0 };   // the trees sway only up close: from afar it would only sparkle
  const NC = 16, cloudU = { value: Array.from({ length: NC }, () => new THREE.Vector3(0, 0, 1)) }; let ucId = 0;
  function underClouds(mat, wind = false, clip = '', uv = '', post = '') { const prev = mat.onBeforeCompile, id = 'uc' + ucId++; mat.customProgramCacheKey = () => id;
    mat.onBeforeCompile = (sh, r) => { prev?.call(mat, sh, r); sh.uniforms.uCl = cloudU; sh.uniforms.uTime = flow; sh.uniforms.uSway = sway; const has = sh.vertexShader.includes('vWP');
      if (!has) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uTime, uSway;').replace('#include <begin_vertex>', `#include <begin_vertex>
        ${wind ? 'float sw_ = uTime * 1.6 + instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.1 + position.x * 6.; transformed.x += sin(sw_) * .02 * uSway * position.y; transformed.z += cos(sw_ * .8) * .014 * uSway * position.y;' : ''}
        vec4 wp_ = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
        wp_ = instanceMatrix * wp_;
        #endif
        vWP = (modelMatrix * wp_).xyz;`);
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', `
        ${has ? '' : 'varying vec3 vWP;'} uniform vec3 uCl[${NC}];
        float cloudShade() { float s = 0.; for (int i = 0; i < ${NC}; i++) s = max(s, 1. - smoothstep(.3, 1., length(vWP.xz - uCl[i].xy) / uCl[i].z)); return 1. - s * .3; }
        void main() { ${clip}`)
        .replace('#include <opaque_fragment>', post + 'outgoingLight *= cloudShade();\n#include <opaque_fragment>');
      if (uv) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `vec2 uvj; ${uv} diffuseColor *= texture2D(map, uvj);`).replace('texture2D(tFar, vMapUv)', 'texture2D(tFar, uvj)'); }; }
  const clouds = [];
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    let rs = 11; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 40; k++) { const x = 60 + rnd() * 136, y = 70 + rnd() * 116, r = 28 + rnd() * 44, rg = g.createRadialGradient(x, y, 0, x, y, r);   // a puff from overlapping soft blobs
      rg.addColorStop(0, 'rgba(255,255,255,.1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 256, 256); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < NC; i++) { const grp = new THREE.Group(), r = 5 + rnd() * 5, mats = [];
      for (let k = 0; k < 7; k++) { const m = new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, depthWrite: false, opacity: .3 + rnd() * .25, rotation: rnd() * 6.28 });
        const sp = new THREE.Sprite(m), w = r * (.8 + rnd() * .7); sp.scale.set(w, w * .62, 1); sp.position.set((rnd() - .5) * r * 1.2, rnd() * 1.4, (rnd() - .5) * r * .8); m.userData.o = m.opacity; mats.push(m); grp.add(sp); }
      grp.position.set(-105 + rnd() * 210, 0, -90 + rnd() * 122); scene.add(grp); clouds.push({ g: grp, r, sp: .55 + rnd() * .5, mats, lift: i % 3 ? 1.6 + rnd() * 2.2 : .3 + rnd() * .9 }); } }   // every third one hugs the ridges
  const ridge = z => z > 15 ? 1 : z > -50 ? 1 + (15 - z) / 65 * 8 : Math.min(11.5, 9 + (-50 - z) / 20);   // how high the land stands, south (plain) to north (peaks)
  const SUN0 = SUN_DIR.clone();                                             // the baked ground's sun: cloud shadows fall with it
  function weather(dt) { const k = THREE.MathUtils.smoothstep(cam.dist, 14, 45);   // close to the ground the clouds themselves clear; their shadows stay
    clouds.forEach((c, i) => { const p = c.g.position; p.x += c.sp * dt; p.z += c.sp * .22 * dt; if (p.x > 105) p.x = -105; if (p.z > 34) p.z = -90; p.y = ridge(p.z) + c.lift; const hi = THREE.MathUtils.smoothstep(ridge(p.z), 2.5, 8), w = .25 + .75 * hi; c.g.scale.setScalar(.4 + .6 * hi);   // over the valley: small, faint wisps
      c.g.visible = k > .01; for (const m of c.mats) m.opacity = m.userData.o * k * w;
      cloudU.value[i].set(p.x - SUN0.x / SUN0.y * p.y, p.z - SUN0.z / SUN0.y * p.y, c.r * 1.15 * (.4 + .6 * hi)); }); }

  // ── land + landmarks ───────────────────────────────────────────────────────
  const KEYS = { AIRPORT: 'airport', HEALTH: 'health', DAM: 'dam', CHOEGO: 'choego', OLDTOWN: 'oldtown', CHORTEN: 'chorten', STUPA: 'stupa', ZHABTOG: 'zhabtog' };
  const LAND = /^(GMC_Plate|BHUTAN_Clay|CLAY_Plain)/;
  const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .94, metalness: 0 });
  // the Gelephu plate shows ground.jpg as it is: Cycles' own light, material detail and soft shadows, already through Blender's view transform
  const plateMat = new THREE.MeshBasicMaterial({ map: ground, toneMapped: false }),   // offset: where it lies on the clay it wins, no depth flicker
    clayMat = new THREE.MeshBasicMaterial({ map: clayTex, toneMapped: false });
  // from afar the plate shows ground_far.jpg instead: the same ground rendered with the whole forest standing on it (the live trees are a share of it)
  const far = { value: 1 };
  // water keeps flowing: where the baked ground is river-blue, glints drift downhill (the terrain's own slope gives the direction, south where it is flat)
  const flow = { value: 0 };
  plateMat.onBeforeCompile = sh => { sh.uniforms.tFar = { value: groundFar }; sh.uniforms.uFar = far; sh.uniforms.uTime = flow; sh.uniforms.uSunW = { value: SUN_DIR }; sh.uniforms.tWater = { value: waterTex }; sh.uniforms.uGlint = { value: [new THREE.Vector4(-27.16,20.84,-19.39,26.27), new THREE.Vector4(-14.01,22.48,-12.1,12.52), new THREE.Vector4(-2.71,14.38,-3.11,9.78), new THREE.Vector4(4.48,10.19,4.98,8.37), new THREE.Vector4(12.35,6.19,12.75,5.5), new THREE.Vector4(-10.24,5.52,-10.31,4.39)] };   // experiment_1: river reaches the user marked for sun sparkle
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tFar, tWater; uniform float uFar, uTime; uniform vec3 uSunW; uniform vec4 uGlint[6]; varying vec3 vWP; varying vec3 vWN;
      float wh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float wn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(wh(i), wh(i + vec2(1, 0)), f.x), mix(wh(i + vec2(0, 1)), wh(i + vec2(1, 1)), f.x), f.y); }
      float wf(vec2 p) { return wn(p) * .6 + wn(p * 2.3 + 4.1) * .4; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float wet = smoothstep(.02, .09, diffuseColor.b - diffuseColor.r);
      if (wet > 0.) { vec2 d = normalize(vWN.xz + vec2(0., .04)), q = vWP.xz * 14.; float t = uTime * .22, p1 = fract(t), p2 = fract(t + .5);
        float n = mix(wf(q - d * p1 * 3.), wf(q - d * p2 * 3. + 7.3), abs(1. - 2. * p1));      // two phases cross-faded: the pattern travels without ever stretching
        diffuseColor.rgb += wet * (smoothstep(.5, .85, n) * .16 - (1. - n) * .035) * (1. - uFar) * (1. - smoothstep(.2, .7, fwidth(q.x) + fwidth(q.y))); }   // gone before the grain is smaller than a pixel: no sparkle from afar
      diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tFar, vMapUv).rgb, uFar);
      float wm_ = texture2D(tWater, (vWP.xz - vec2(${f3(PX0)}, ${f3(PZ0)})) / vec2(${f3(PSX)}, ${f3(PSZ)})).r, water_ = max(smoothstep(.3, .8, wm_), wet * smoothstep(.05, .3, wm_));
      if (water_ > 0.) { // experiment_1: real water reads dark and deep from above, mirrors the pale sky at a glancing angle and throws back the sun
        vec3 vd = normalize(vWP - cameraPosition), rf = reflect(vd, vec3(0., 1., 0.)); float fr = pow(1. - abs(vd.y), 4.);
        float rip = wf(vWP.xz * 22. + uTime * vec2(.05, .11)) - .5, gl = pow(max(dot(normalize(rf + vec3(rip, 0., rip) * .25), uSunW), 0.), 60.);
        vec3 deep = mix(vec3(.014, .042, .040), vec3(.032, .072, .058),   /* linear light: on screen a deep green-teal */ smoothstep(.3, .7, wf(vWP.xz * 1.3)));
        vec3 w = mix(deep, vec3(.42, .50, .55), .06 + .6 * fr) + vec3(1., .9, .7) * gl * 1.4;
        // sun on the water, only along the marked reaches: a warm sheen with sparkles that twinkle as the ripples move
        float gm = 0.; for (int i = 0; i < 6; i++) { vec2 a = uGlint[i].xy, b = uGlint[i].zw, ab = b - a; float t = clamp(dot(vWP.xz - a, ab) / dot(ab, ab), 0., 1.); gm = max(gm, 1. - smoothstep(.15, .9, length(vWP.xz - a - ab * t))); }
        if (gm > 0.) { float fq = clamp(6. / length(vWP - cameraPosition), .25, 1.);   // sparkles grow as we pull back, so they still read from the opening view
          float sp = smoothstep(.7, .9, wf(vWP.xz * 38. * fq + uTime * vec2(.4, -.3)) * wf(vWP.xz * 17. * fq - uTime * vec2(.2, .35)) * 1.6);
          w += gm * (vec3(.55, .42, .22) * .6 * (.6 + .4 * wf(vWP.xz * 3. + uTime * .1)) + vec3(1.6, 1.4, 1.) * sp); }
        diffuseColor.rgb = mix(diffuseColor.rgb, w, water_ * .92 * (1. - uFar * .3)); }
      { // the green carpet: open ground (coloured, not water, clay, road or sandbank) turns to lush moss and grass, in yellow-green and deep patches, with a fine velvet grain up close
        vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), lum = dot(c, vec3(.3, .59, .11));
        float land = smoothstep(.27, .42, (mx - mn) / max(mx, .001)) * (1. - smoothstep(0., .04, c.b - c.r)) * smoothstep(.07, .16, lum);
        float patch_ = wf(vWP.xz * .55 + 3.), mott = wf(vWP.xz * 5.);
        vec3 lush = lum * mix(vec3(.40, .90, .20), vec3(.80, 1.04, .17), smoothstep(.3, .75, patch_)) * (.88 + .24 * mott)
          * (.93 + .14 * wf(vWP.xz * vec2(.9, .5) + uTime * vec2(.16, .05)));   // experiment_1: the wind's sheen rolling over the meadow
        float fw = fwidth(vWP.x) + fwidth(vWP.z), fine = 0.;
        if (fw < .016) { fine = (wf(vWP.xz * 70.) - .5) * (1. - smoothstep(.004, .016, fw)); if (fw < .005) fine += (wf(vec2(vWP.x * 45., vWP.z * 230.)) - .5) * (1. - smoothstep(.0012, .005, fw)); }   // (same result: beyond these widths the weights are exactly 0)
        diffuseColor.rgb = mix(c, lush * (1. + fine * .42), land * .85); }`); };
  // the table round the country: one flat tone, read from the baked ground's southern plain
  const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'), ci = ground.image;
  cv.drawImage(ci, ci.width * .5, ci.height * .97, 16, 16, 0, 0, 1, 1); const px = cv.getImageData(0, 0, 1, 1).data;
  const plainMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(px[0] / 255, px[1] / 255, px[2] / 255, THREE.SRGBColorSpace), toneMapped: false });
  // The flat table (CLAY_Plain) lies under the whole country at the plain's own height: the plate's and the clay's plains flickered against it, and it
  // showed through every channel that dips below it. It is only needed round the country, so it is cut away under the clay's footprint (less a rim it shares
  // with the clay's edge). Clay and plate cross as Blender built them (the clay drops away under the plate): the baked ground matches that.
  const cb = new THREE.Box3(); gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (o.isMesh && /^BHUTAN_Clay/.test(o.name + '|' + (o.parent?.name ?? ''))) cb.expandByObject(o); });
  // Where the plate dips under the clay (within a unit or so of its edge, along a jagged line) both baked contact shadow. Neither shows it: the clay takes
  // its colour from .4 outside the plate's edge, and the plate's outer unit shows that very same clay colour (fading to its own by 1.6 in), so the two
  // surfaces are one colour wherever they cross. shortcut: clay colours smear up to 2 units inward along the edge; re-bake clay without the plate to drop it.
  const [pa, pb] = meta.plate, R0 = [Math.min(pa[0], pb[0]), Math.min(pa[2], pb[2])], R1 = [Math.max(pa[0], pb[0]), Math.max(pa[2], pb[2])], f3 = v => v.toFixed(4);
  const SNAP = `vec2 lo = vec2(${f3(R0[0] - .4)}, ${f3(R0[1] - .4)}), hi = vec2(${f3(R1[0] + .4)}, ${f3(R1[1] + .4)}), pc = vWP.xz; float dIn = -1.;
    if (all(greaterThan(pc, lo)) && all(lessThan(pc, hi))) { vec2 dl = pc - lo, dh = hi - pc; dIn = min(min(dl.x, dh.x), min(dl.y, dh.y));
      if (dIn == dl.x) pc.x = lo.x; else if (dIn == dh.x) pc.x = hi.x; else if (dIn == dl.y) pc.y = lo.y; else pc.y = hi.y; }`;
  const CS = `vec2(${f3(1 / (cb.max.x - cb.min.x))}, ${f3(1 / (cb.max.z - cb.min.z))})`;
  { const prev = plateMat.onBeforeCompile; plateMat.onBeforeCompile = (sh, r) => { prev?.call(plateMat, sh, r); sh.uniforms.tClay = { value: clayMat.map };
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform sampler2D tClay;\nvoid main() {'); }; }
  underClouds(plateMat, false, '', `vec2 pj = clamp(vWP.xz, vec2(${f3(R0[0] + 1.6)}, ${f3(R0[1] + 1.6)}), vec2(${f3(R1[0] - 1.6)}, ${f3(R1[1] - 1.6)}));
    uvj = vMapUv + (pj - vWP.xz) * vec2(${f3(1 / (R1[0] - R0[0]))}, ${f3(1 / (R1[1] - R0[1]))});`,
    `{ ${SNAP} outgoingLight = mix(outgoingLight, texture2D(tClay, (pc - vec2(${f3(cb.min.x)}, ${f3(cb.min.z)})) * ${CS}).rgb, 1. - smoothstep(1.4, 2., dIn)); }\n`);
  // 10 inside the clay's outline the table takes over from the clay's plain (it lies 5 mm above it): the low clay fades to the table's colour before that line
  { const prev = clayMat.onBeforeCompile; clayMat.onBeforeCompile = (sh, r) => { prev?.call(clayMat, sh, r); sh.uniforms.uPlain = { value: plainMat.color };
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uPlain;\nvoid main() {'); }; }
  underClouds(clayMat, false, '', `${SNAP} uvj = vMapUv + (pc - vWP.xz) * ${CS};`,
    `{ vec2 e0 = vWP.xz - vec2(${f3(cb.min.x)}, ${f3(cb.min.z)}), e1 = vec2(${f3(cb.max.x)}, ${f3(cb.max.z)}) - vWP.xz;
      outgoingLight = mix(outgoingLight, uPlain, (1. - smoothstep(11., 17., min(min(e0.x, e1.x), min(e0.y, e1.y)))) * (1. - smoothstep(.6, .68, vWP.y))); }\n`);
  underClouds(plainMat, false, `if (all(greaterThan(vWP.xz, vec2(${(cb.min.x + 10).toFixed(3)}, ${(cb.min.z + 10).toFixed(3)}))) && all(lessThan(vWP.xz, vec2(${(cb.max.x - 10).toFixed(3)}, ${(cb.max.z - 10).toFixed(3)})))) discard;`);
  // the elephant herd crosses its clearing: the rigged herd (herd.glb) replaces map.glb's frozen pose and walks a stretch of its clip, fading in and out at the ends
  gltf.scene.getObjectByName('LM_ELEPHANT_HERD')?.removeFromParent();
  // It walks the trail marked on the page (east of Choego, across the river to the forest edge), turns round and walks back: always there.
  const herdRoot = herdGltf.scene.getObjectByName('LM_ELEPHANT_HERD') ?? herdGltf.scene, herdMix = new THREE.AnimationMixer(herdGltf.scene);
  for (const o of herdGltf.scene.getObjectsByProperty('isMesh', true)) { if (/^Icosphere/.test(o.name)) o.removeFromParent(); else { o.castShadow = true; o.frustumCulled = false; } }   // Icosphere: helper balls from the source file
  for (const a of herdGltf.animations) herdMix.clipAction(a).play();
  scene.add(herdGltf.scene);
  const TA = new THREE.Vector3(9.4, 0, 5.17), TB = new THREE.Vector3(17, 0, 4.17),   /* experiment_1: moved 430 m north onto the walkway the user marked, 2026-12-11 */ TL = TA.distanceTo(TB), TD = TB.clone().sub(TA).normalize(), YAW = Math.atan2(TD.x, TD.z);
  herdRoot.scale.divideScalar(LAND_K);   // experiment: the herd shrinks with the other structures (its pace follows)
  const HS = herdRoot.scale.z, CLIP = herdGltf.animations[0]?.duration ?? 36, STEP = .85 * HS, LEG = TL / STEP, TURN = 6, ZC = -1.6;   // the clip itself carries the herd .85 m/s along its own z, from ZC m; we place the root so the herd is where the trail says
  const rigs = herdRoot.children.filter(o => /_Rig$/.test(o.name)), RP = new THREE.Vector3();
  function walkHerd(now) { const u = now % (2 * (LEG + TURN)), ss = x => x * x * (3 - 2 * x); let d, yaw;
    if (u < LEG) { d = u * STEP; yaw = YAW; } else if (u < LEG + TURN) { d = TL; yaw = YAW + Math.PI * ss((u - LEG) / TURN); }
    else if (u < 2 * LEG + TURN) { d = TL - (u - LEG - TURN) * STEP; yaw = YAW + Math.PI; } else { d = 0; yaw = YAW + Math.PI * (1 + ss((u - 2 * LEG - TURN) / TURN)); }
    const t = now % CLIP, off = (ZC + .85 * t) * HS, x = TA.x + TD.x * d, z = TA.z + TD.z * d;
    herdMix.setTime(t); herdRoot.rotation.set(0, yaw, 0); herdRoot.position.set(x - Math.sin(yaw) * off, groundAt(x, z), z - Math.cos(yaw) * off);
    for (const r of rigs) r.position.y = 0;
    herdRoot.updateMatrixWorld(true);
    // experiment_1: the clip carries the animals a little to one side of the root; pull the herd back sideways so its middle walks the trail itself (and so the ford)
    { let cx = 0, cz = 0; for (const r of rigs) { r.getWorldPosition(RP); cx += RP.x; cz += RP.z; } cx /= rigs.length; cz /= rigs.length;
      const e = (cx - x) * -TD.z + (cz - z) * TD.x; herdRoot.position.x += TD.z * e; herdRoot.position.z -= TD.x * e; herdRoot.updateMatrixWorld(true); }
    for (const r of rigs) { r.getWorldPosition(RP); r.position.y = (groundAt(RP.x, RP.z) + .005 - herdRoot.position.y) / HS; } }   // each animal stands on the ground under it, not on the herd's
  const marks = new Map(), pickables = [];
  gltf.scene.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
    if (LAND.test(o.name) || LAND.test(o.parent?.name ?? '')) {
      if (/^GMC_Plate/.test(o.name) || /^GMC_Plate/.test(o.parent?.name ?? '')) { o.material = plateMat; o.castShadow = false; o.receiveShadow = false; }
      else { o.material = /^BHUTAN_Clay/.test(o.name) || /^BHUTAN_Clay/.test(o.parent?.name ?? '') ? clayMat : plainMat; o.castShadow = false; o.receiveShadow = false; }
      return; }
    for (const m of [].concat(o.material)) { if (m.map) m.map.anisotropy = 8; m.envMapIntensity = 1; } });
  for (const o of [...gltf.scene.children]) if (/^(Sphere|Cylinder)/.test(o.name)) o.removeFromParent();   // the render's label pins: the site has no pins
  scene.add(gltf.scene); gltf.scene.updateMatrixWorld(true); gltf.scene.matrixWorldAutoUpdate = false;   // 2 600 nodes that never move: no need to walk them every frame
  for (const o of gltf.scene.children) {
    const key = KEYS[/^LM_([A-Z]+)$/.exec(o.name)?.[1]]; if (!key) continue;
    const box = new THREE.Box3().setFromObject(o), s = box.getSize(new THREE.Vector3());
    marks.set(key, { key, root: o, center: box.getCenter(new THREE.Vector3()), top: box.max.y, radius: Math.max(s.x, s.z) / 2,
      yaw: new THREE.Euler().setFromQuaternion(o.quaternion, 'YXZ').y / D2R, scale: o.scale.x });   // scale: map units per metre of the landmark's own page
    o.traverse(c => { if (c.isMesh) { c.userData.lm = key; pickables.push(c); } });
  }


  // ── grass: small tufts on the meadow and sand round the camera's target, only up close. Each stands on the plate's own height, takes the baked
  //    ground's colour under it (so it sits in the picture), keeps off water, roads, clay and the landmarks, and leans with the wind. ──
  const GRASS = { W: 1250, H: 587, CELL: .0106, RAD: LITE ? 2 : 3.4, MAX: LITE ? 132000 : 450000 };   // 6x denser, tiny tufts   // experiment_1: finer and denser: a carpet, not tufts            // W x H: the plate's vertex grid (v7)
  const grassGrow = { value: 0 }; let grassAt = null, grassH = null, grassPx = null, grassIM = null;
  { const pos = [], col = [];
    for (let k = 0; k < 9; k++) { const a = k * 2.4 + .3, c = Math.cos(a), sn = Math.sin(a), t = .5 + (k * .37 % 1) * .5, o = .1 + (k * .53 % 1) * .45, lean = .18 + (k * .29 % 1) * .2;   // nine thin blades, nearly upright, scattered over the tuft's foot
      pos.push(c * o - sn * .09, 0, sn * o + c * .09, c * o + sn * .09, 0, sn * o - c * .09, c * (o + lean * t), t, sn * (o + lean * t)); col.push(.72, .72, .72, .72, .72, .72, 1.12, 1.12, 1.12); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false });
    mat.onBeforeCompile = sh => { sh.uniforms.uGrow = grassGrow; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uGrow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= uGrow; transformed.x += sin(uTime * 2.2 + instanceMatrix[3].x * 9. + instanceMatrix[3].z * 5.) * .22 * transformed.y;'); };
    underClouds(mat, true);
    grassIM = new THREE.InstancedMesh(geo, mat, GRASS.MAX); grassIM.frustumCulled = false; grassIM.count = 0; grassIM.visible = false; scene.add(grassIM); }
  const PX0 = Math.min(meta.plate[0][0], meta.plate[1][0]), PZ0 = Math.min(meta.plate[0][2], meta.plate[1][2]), PSX = Math.abs(meta.plate[1][0] - meta.plate[0][0]), PSZ = Math.abs(meta.plate[1][2] - meta.plate[0][2]);
  function groundInit() { const { W, H } = GRASS, v = new THREE.Vector3(); grassH = new Float32Array(W * H);   // the plate's heights, read once from its own vertices
    scene.traverse(o => { if (o.material !== plateMat) return; const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); grassH[Math.round((v.z - PZ0) / PSZ * (H - 1)) * W + Math.round((v.x - PX0) / PSX * (W - 1))] = v.y; } }); }
  /** the Gelephu ground's height under (x, z) */
  function groundAt(x, z) { if (!grassH) groundInit(); const { W, H } = GRASS, fx = Math.min(Math.max((x - PX0) / PSX, 0), .999) * (W - 1), fz = Math.min(Math.max((z - PZ0) / PSZ, 0), .999) * (H - 1);
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, h = (a, c) => grassH[c * W + a];
    return (h(ix, iz) * (1 - tx) + h(ix + 1, iz) * tx) * (1 - tz) + (h(ix, iz + 1) * (1 - tx) + h(ix + 1, iz + 1) * tx) * tz; }
  function groundPx() { if (grassPx) return grassPx; const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 960 }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(ground.image, 0, 0, 2048, 960); return grassPx = g.getImageData(0, 0, 2048, 960).data; }
  // experiment_1, 2026-12-13: the grass patch (some 400 000 cells to weigh) used to be rebuilt in ONE frame whenever the view came low and moved: a
  // 0.3 s freeze in the middle of every dive. It is now built a few milliseconds per frame into the same arrays and shown when complete; and the
  // director says where a flight will land (grassAim), so the patch is ready there before the camera comes down.
  let grassJob = null, grassAim = null;
  const GT = { M: new THREE.Matrix4(), P: new THREE.Vector3(), Q: new THREE.Quaternion(), S: new THREE.Vector3(), UP: new THREE.Vector3(0, 1, 0), C: new THREE.Color() };
  const ghs = (i, j, k) => { const t = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return t - Math.floor(t); };
  function grassStep(ms) { const J = grassJob, { CELL, RAD, MAX } = GRASS, x0 = PX0, z0 = PZ0, sx = PSX, sz = PSZ, hs = ghs, { M, P, Q, S, UP, C } = GT, lms = J.lms, t0 = performance.now();
    groundPx();
    const iEnd = (J.cx + RAD) / CELL, j0 = Math.floor((J.cz - RAD) / CELL), jEnd = (J.cz + RAD) / CELL;
    for (; J.i <= iEnd && J.n < MAX; J.i++) { const i = J.i;
      for (let j = j0; j <= jEnd && J.n < MAX; j++) {
      const x = (i + hs(i, j, 1)) * CELL, z = (j + hs(i, j, 2)) * CELL, d = Math.hypot(x - J.cx, z - J.cz); if (d > RAD) continue;
      const u = (x - x0) / sx, w = (z - z0) / sz; if (u < .01 || u > .99 || w < .01 || w > .99) continue;
      const o = (Math.floor(w * 960) * 2048 + Math.floor(u * 2048)) * 4, r = grassPx[o], g = grassPx[o + 1], b = grassPx[o + 2], mx = Math.max(r, g, b);
      if (b > r + 10 || mx - Math.min(r, g, b) < mx * .2 || mx > 225) continue;                         // water · grey clay, roads · pale sandbanks
      if (lms.some(m => Math.hypot(x - m.center.x, z - m.center.z) < m.radius * .9)) continue;
      if (hamlets.some(h => Math.hypot(x - h.x, z - h.z) < h.r * .8)) continue;   // experiment_1: a house's own yard is mown
      const y = groundAt(x, z);
      const k = 1 - THREE.MathUtils.smoothstep(d, RAD * .55, RAD), sc = .7 + hs(i, j, 3) * .6, tone = .7 + hs(i, j, 4) * .42;   // thins out to the patch's edge
      grassIM.setMatrixAt(J.n, M.compose(P.set(x, y - .002, z), Q.setFromAxisAngle(UP, hs(i, j, 5) * 6.28), S.set(.014 * sc * k, .012 * sc * (.6 + .4 * k), .014 * sc * k)));
      grassIM.setColorAt(J.n++, C.setRGB(r / 255 * .5 * tone, g / 255 * .98 * tone, b / 255 * .3 * tone, THREE.SRGBColorSpace)); }
      if (performance.now() - t0 > ms) { J.i++; return; } }
    grassIM.count = J.n; grassIM.instanceMatrix.needsUpdate = true; if (grassIM.instanceColor) grassIM.instanceColor.needsUpdate = true; grassAt = [J.cx, J.cz]; grassJob = null; }
  function grassTick() { const g = 1 - THREE.MathUtils.smoothstep(cam.dist, 10, 26); grassGrow.value = g; grassIM.visible = g > .01;
    const ax = grassAim ? grassAim.x : cam.tx, az = grassAim ? grassAim.z : cam.tz;
    if (grassJob && Math.hypot(ax - grassJob.cx, az - grassJob.cz) > .8) grassJob = null;
    if (!grassJob && (grassAim || grassIM.visible) && (!grassAt || Math.hypot(ax - grassAt[0], az - grassAt[1]) > .8))
      grassJob = { cx: ax, cz: az, i: Math.floor((ax - GRASS.RAD) / GRASS.CELL), n: 0, lms: [...marks.values()] };
    if (grassJob) grassStep(5); }

  // ── experiment_1: hamlets of Bhutanese houses (Downloads/Gelephu-Elements, made light by 5_scripts/prep_houses.py), set out like the hill villages:
  //    a dozen or so small clusters on gentle, dry ground, each house on a little terrace of its own, facing down the slope, a soft shadow under it.
  //    The forest keeps clear of them. Seeded: the same villages every visit. ──
  const hamlets = [];
  { const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4242), px = groundPx(), lms = [...marks.values()], CITY = { x: 20.5, z: 6.5, r: 5.5 };
    const dry = (x, z) => { const u = (x - PX0) / PSX, w = (z - PZ0) / PSZ; if (u < .03 || u > .97 || w < .04 || w > .96) return false; const q = (Math.floor(w * 960) * 2048 + Math.floor(u * 2048)) * 4; return !(px[q + 2] > px[q] + 6); };
    const slope = (x, z) => Math.hypot(groundAt(x + .06, z) - groundAt(x - .06, z), groundAt(x, z + .06) - groundAt(x, z - .06)) / .12;
    const free = (x, z, pad) => !lms.some(m => Math.hypot(x - m.center.x, z - m.center.z) < m.radius + pad) && Math.hypot(x - CITY.x, z - CITY.z) > CITY.r;
    const spots = [], NH = LITE ? 7 : 14;
    for (let t = 0; t < 4000 && spots.length < NH; t++) { const x = -50 + rnd() * 100, z = -22 + rnd() * 46, y = groundAt(x, z);
      if (y < .7 || y > 5.5 || !dry(x, z) || slope(x, z) > .45 || !free(x, z, 2.2) || spots.some(p => Math.hypot(p.x - x, p.z - z) < 7)) continue;
      spots.push({ x, z }); }
    const per = houseGltfs.map(() => []), H = .17;   // H: a house's width on the map (its 7-8 m model scaled like the other structures)
    const lanes = [];
    for (const sp of spots) { const n = 4 + Math.floor(rnd() * (LITE ? 5 : 8)); let a = rnd() * 6.283, x = sp.x, z = sp.z; const lane = []; lanes.push(lane);
      for (let i = 0, k = 0; i < n && k < 60; k++) { a += (rnd() - .5) * 1.6; const st = .28 + rnd() * .22; const nx = x + Math.cos(a) * st, nz = z + Math.sin(a) * st;   // the lane wanders on from house to house
        if (!dry(nx, nz) || slope(nx, nz) > .6 || !free(nx, nz, .6)) { a += 2; continue; } x = nx; z = nz;
        const y = groundAt(x, z), gx = groundAt(x + .1, z) - groundAt(x - .1, z), gz = groundAt(x, z + .1) - groundAt(x, z - .1), down = Math.atan2(-gx, -gz);
        const kind = rnd() < .5 ? 0 : rnd() < .6 ? 1 : 2, sc = H / 8 * (.85 + rnd() * .35);
        const yaw = (Math.hypot(gx, gz) > .01 ? down : rnd() * 6.283) + (rnd() - .5) * .5; lane.push([x + Math.sin(yaw) * .13, z + Math.cos(yaw) * .13]);   // the lane runs past each front door
        per[kind].push({ x, y: y - .004, z, yaw, sc }); hamlets.push({ x, z, r: .2 }); i++; } }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();
    houseGltfs.forEach((g, k) => { if (!per[k].length) return; g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (m.map) m.map.anisotropy = 4; m.envMapIntensity = 1; }
        const im = new THREE.InstancedMesh(o.geometry, o.material, per[k].length); im.castShadow = im.receiveShadow = true;
        per[k].forEach((h, i) => im.setMatrixAt(i, M.compose(P.set(h.x, h.y, h.z), Q.setFromAxisAngle(UP, h.yaw), S.setScalar(h.sc)).multiply(o.matrixWorld)));
        im.computeBoundingSphere(); scene.add(im); }); });
    // the soft shadow each house leaves on its plot (the ground is a baked image: it has none of its own for them)
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), cg = c.getContext('2d'), rg = cg.createRadialGradient(32, 32, 4, 32, 32, 32);
    rg.addColorStop(0, 'rgba(0,0,0,.55)'); rg.addColorStop(.55, 'rgba(0,0,0,.3)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); cg.fillStyle = rg; cg.fillRect(0, 0, 64, 64);
    const sm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), hamlets.length);
    let si = 0; per.flat().forEach(h => sm.setMatrixAt(si++, M.compose(P.set(h.x - SUN_DIR.x * .02, h.y + .006, h.z - SUN_DIR.z * .02), Q.identity(), S.set(.3, 1, .3)))); sm.renderOrder = 1; scene.add(sm);
    // the lanes: pale, worn dirt tracks from door to door, draped on the ground, soft at their edges
    { const pos = [], uv = [], idx = [], W = .028, A = new THREE.Vector3(), B = new THREE.Vector3();
      for (const ln of lanes) { if (ln.length < 2) continue;
        const cur = new THREE.CatmullRomCurve3(ln.map(([x, z]) => new THREE.Vector3(x, 0, z))), L = cur.getLength(), N = Math.max(4, Math.ceil(L / .03)), b0 = pos.length / 3;
        for (let i = 0; i <= N; i++) { cur.getPointAt(i / N, A); cur.getTangentAt(i / N, B); const w = W * (.8 + .4 * Math.sin(i * .7 + ln[0][0])), nx = -B.z * w, nz = B.x * w;
          for (const sd of [-1, 1]) { const x = A.x + nx * sd, z = A.z + nz * sd; pos.push(x, groundAt(x, z) + .006, z); uv.push((sd + 1) / 2, i * .3); }
          if (i) idx.push(b0 + 2 * i - 2, b0 + 2 * i - 1, b0 + 2 * i, b0 + 2 * i - 1, b0 + 2 * i + 1, b0 + 2 * i); } }
      const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), cg = c.getContext('2d'), lg = cg.createLinearGradient(0, 0, 64, 0);
      lg.addColorStop(0, 'rgba(196,178,140,0)'); lg.addColorStop(.3, 'rgba(196,178,140,.85)'); lg.addColorStop(.7, 'rgba(188,170,132,.85)'); lg.addColorStop(1, 'rgba(196,178,140,0)'); cg.fillStyle = lg; cg.fillRect(0, 0, 64, 64);
      for (let k = 0; k < 90; k++) { cg.fillStyle = `rgba(120,100,70,${.08 + Math.random() * .12})`; cg.fillRect(14 + Math.random() * 36, Math.random() * 64, 2, 3); }   // wheel ruts and stones
      const tex = new THREE.CanvasTexture(c); tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
      const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }); underClouds(m);
      const lm = new THREE.Mesh(geo, m); lm.renderOrder = 1; scene.add(lm); }
    console.info('[map] hamlets', spots.length, 'houses', hamlets.length); }

  // ── experiment_1: a ford of stepping stones where the herd's trail crosses the river (asked on the page, 2026-12-11): flat, rounded river stones,
  //    wet and dark at their feet, a band about the herd's width, laid only where the water map says there is water ──
  { const c = Object.assign(document.createElement('canvas'), { width: waterTex.image.width, height: waterTex.image.height }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(waterTex.image, 0, 0);
    const wd = g.getImageData(0, 0, c.width, c.height).data, wet = (x, z) => wd[(Math.floor((z - PZ0) / PSZ * c.height) * c.width + Math.floor((x - PX0) / PSX * c.width)) * 4] / 255;
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77), geo = new THREE.IcosahedronGeometry(1, 2), st = [];
    const A0 = TA.clone().lerp(TB, .16), A1 = TA.clone().lerp(TB, .68), L = A0.distanceTo(A1), D = A1.clone().sub(A0).normalize(), N = new THREE.Vector3(-D.z, 0, D.x);   // across the marked stretch, along the trail
    for (let d = 0; d < L; d += .032) for (let k = 0; k < 4; k++) { const off = (rnd() - .5) * .4, x = A0.x + D.x * d + N.x * off + (rnd() - .5) * .03, z = A0.z + D.z * d + N.z * off + (rnd() - .5) * .03;
      if (wet(x, z) < .25 || rnd() < .25) continue; const r = .016 + rnd() * .022; st.push({ x, z, r, h: .35 + rnd() * .25, yaw: rnd() * 6.28, tone: .75 + rnd() * .35 }); }
    const m = new THREE.MeshStandardMaterial({ color: 0x8a8378, roughness: .55, metalness: 0 });   // wet-ish: a little sheen
    const im = new THREE.InstancedMesh(geo, m, st.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    st.forEach((o, i) => { im.setMatrixAt(i, M.compose(P.set(o.x, groundAt(o.x, o.z) + o.r * o.h * .35, o.z), Q.setFromEuler(new THREE.Euler(0, o.yaw, 0)), S.set(o.r * 1.25, o.r * o.h, o.r)));
      im.setColorAt(i, C.setRGB(.55 * o.tone, .52 * o.tone, .47 * o.tone)); });
    im.castShadow = im.receiveShadow = true; underClouds(m); scene.add(im);
    // the gaps between them fill with gravel and pebbles: small, angular, of mixed colours (a different stone: faceted, not rounded)
    const pb = [], pgeo = new THREE.DodecahedronGeometry(1, 0);
    for (let d = 0; d < L; d += .004) for (let k = 0; k < 6; k++) { const off = (rnd() - .5) * .44, x = A0.x + D.x * d + N.x * off + (rnd() - .5) * .01, z = A0.z + D.z * d + N.z * off + (rnd() - .5) * .01;
      if (wet(x, z) < .25 || rnd() < .2) continue; if (st.some(o => Math.hypot(o.x - x, o.z - z) < o.r * 1.05)) continue;   // not under a big one: in its gaps
      pb.push({ x, z, r: .004 + rnd() ** 2 * .01, h: .4 + rnd() * .5, a: rnd() * 6.28, b: rnd() * 6.28, tone: rnd() }); }
    const pm = new THREE.MeshStandardMaterial({ roughness: .7, metalness: 0, flatShading: true }), pim = new THREE.InstancedMesh(pgeo, pm, pb.length);
    const PAL = [[.50, .47, .42], [.36, .34, .31], [.58, .54, .47], [.44, .37, .30], [.30, .30, .29]];
    pb.forEach((o, i) => { const c = PAL[Math.floor(o.tone * PAL.length)], j = .85 + (o.tone * 7 % 1) * .3;
      pim.setMatrixAt(i, M.compose(P.set(o.x, groundAt(o.x, o.z) + o.r * o.h * .3, o.z), Q.setFromEuler(new THREE.Euler(o.a * .15, o.b, o.a * .1)), S.set(o.r * (1 + o.tone * .6), o.r * o.h, o.r)));
      pim.setColorAt(i, C.setRGB(c[0] * j, c[1] * j, c[2] * j)); });
    pim.receiveShadow = true; underClouds(pm); scene.add(pim); console.info('[map] ford stones', st.length, 'pebbles', pb.length); }

  // ── experiment_1: the place name floats over the northern hills, a pale serif title in the air: it sits in the scene, so it slides
  //    against the land as the camera moves (parallax), and fades away as we descend ──
  const title = await (async () => { try { await document.fonts.load('300px Marcellus'); } catch (e) {}
    const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 512 }), g = c.getContext('2d');
    g.font = '300px Marcellus, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(255,255,255,.55)'; g.shadowBlur = 28; g.fillStyle = 'rgba(255,255,255,.92)'; g.fillText('Gelephu', 1024, 270);
    g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText('Gelephu', 1024, 270);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false, opacity: 0 });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), m); o.position.set(-3.4, 7.2, -14.3);  o.renderOrder = 10; scene.add(o); return { o, m }; })();
  // experiment_1: a working compass, bottom right: the needle always points to map north as the camera turns; a click turns the view to face north
  const compass = document.createElement('button'); compass.title = 'Face north'; compass.setAttribute('aria-label', 'Compass: turn the map to face north');
  compass.style.cssText = 'position:fixed;right:22px;bottom:22px;width:52px;height:52px;border-radius:50%;z-index:5;cursor:pointer;padding:0;border:1px solid rgba(255,248,235,.55);background:rgba(28,22,16,.38);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 2px 10px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:opacity .5s';   // shown only while the map can be handled (setInteractive)
  compass.innerHTML = '<svg viewBox="-26 -26 52 52" width="52" height="52" style="display:block"><g fill="rgba(255,248,235,.6)" font-family="Jost,sans-serif" font-size="6" text-anchor="middle"><g class="dial">'
    + '<text y="-15" fill="#ffd9a8" font-size="8">N</text><text y="20">S</text><text x="17.5" y="2">E</text><text x="-17.5" y="2">W</text>'
    + '<path d="M0-12 L3.4 0 L0 12 L-3.4 0Z" fill="rgba(255,248,235,.85)"/><path d="M0-12 L3.4 0 L-3.4 0Z" fill="#e0573c"/><circle r="1.6" fill="#2a2018"/></g></g></svg>';
  document.body.appendChild(compass); const dial = compass.querySelector('.dial'), NV = new THREE.Vector3();
  let northDeg = 0, spin = null, dialDeg = '';
  compass.addEventListener('click', () => { if (!interactive) return; goal.on = false; spin?.kill(); spin = gsap.to(cam, { az: cam.az + northDeg, duration: 1.4, ease: 'power2.inOut' }); });
  function compassTick() { NV.set(cam.tx, cam.ty, cam.tz).project(camera); const x0 = NV.x, y0 = NV.y; NV.set(cam.tx, cam.ty, cam.tz - 1).project(camera);
    northDeg = Math.atan2((NV.x - x0) * camera.aspect, NV.y - y0) * 180 / Math.PI;   // the on-screen direction of map north (-z) at the view's centre
    const dd = northDeg.toFixed(1); if (dd !== dialDeg) dial.setAttribute('transform', `rotate(${dialDeg = dd})`); }
  function titleTick() { title.m.opacity = .82 * THREE.MathUtils.smoothstep(cam.dist, 45, 85); title.o.visible = title.m.opacity > .01;
    title.o.rotation.set(0, Math.atan2(camera.position.x - title.o.position.x, camera.position.z - title.o.position.z), 0); }   // stands upright, turns to face us

  // ── experiment_1: a dense Bhutanese village on the slope the user marked (2026-12-11), built like their photo: whitewashed stone ground floor,
  //    a timber upper storey with rows of framed windows (rabsel), and wide two-tier pale-grey metal roofs with a raised lantern on top ──
  { const POLY = [[-8.8, 5.32], [-7.59, 4.78], [-6.5, 5.18], [-6.72, 6.01], [-8.32, 6.42]];
    const inside = (x, z) => { let c = false; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [xi, zi] = POLY[i], [xj, zj] = POLY[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    const tex = (draw, w = 256, h = 128) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const wallT = tex((g, w, h) => { g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9d4c8'; g.fillRect(0, h * .82, w, h * .18);
      for (let x = 30; x < w; x += 70) { g.fillStyle = '#6b3a22'; g.fillRect(x, h * .35, 18, 26); g.fillStyle = '#2a1c14'; g.fillRect(x + 4, h * .35 + 4, 10, 18); } });
    const woodT = tex((g, w, h) => { g.fillStyle = '#7a3f22'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a2c18'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 12, w, 12);
      for (let x = 6; x < w - 20; x += 32) { g.fillStyle = '#f3efe6'; g.fillRect(x, 18, 28, h - 40); g.fillStyle = '#a3482c'; g.fillRect(x + 4, 26, 20, h - 60);
        g.fillStyle = '#3a2016'; g.fillRect(x + 7, 30, 6, h - 68); g.fillRect(x + 15, 30, 6, h - 68); g.fillStyle = '#d8a24a'; g.fillRect(x, 18, 28, 4); } });
    const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .8 }, o));
    const wallM = M({ map: wallT }), woodM = M({ map: woodT }), roofM = M({ color: 0x9aa5a2, roughness: .45, metalness: .35, flatShading: true }), trimM = M({ color: 0x5a2c18 }), plinthM = M({ color: 0xb9b2a4, roughness: .95 }), topM = M({ color: 0xd8a24a, roughness: .5, metalness: .3 });
    [wallM, woodM, roofM, trimM, topM, plinthM].forEach(m => underClouds(m));
    const box = new THREE.BoxGeometry(1, 1, 1), roof = new THREE.ConeGeometry(.75, 1, 4, 1, false, Math.PI / 4); roof.translate(0, .5, 0);
    const add = (g, geo, mat, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = m.receiveShadow = true; g.add(m); };
    function building(w, d, floors, tower, drop) {   // w, d, heights in map units; one storey ~ .05
      const g = new THREE.Group(), base = tower ? .15 : .05 + floors * .035, up = .06 + floors * .012;
      add(g, box, wallM, 0, base / 2, 0, w, base, d);
      add(g, box, plinthM, 0, -drop / 2, 0, w * 1.06, drop, d * 1.06);   // stone footing down to the low side of the slope
      add(g, box, woodM, 0, base + up / 2, 0, w * 1.04, up, d * 1.04);
      add(g, box, trimM, 0, base + up + .006, 0, w * 1.12, .012, d * 1.12);
      const ry = base + up + .012; add(g, roof, roofM, 0, ry, 0, w * 1.5, .028, d * 1.5);            // wide low first roof
      add(g, box, woodM, 0, ry + .03, 0, w * .5, .025, d * .5);                                       // the raised lantern (jabtsho)
      add(g, roof, roofM, 0, ry + .042, 0, w * .85, .022, d * .85);
      add(g, box, topM, 0, ry + .07, 0, .008, .016, .008);
      return g; }
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(8128), placed = [];
    for (let i = 0; i < 3000 && placed.length < 26; i++) {
      const x = -8.8 + rnd() * 2.3, z = 4.78 + rnd() * 1.64; if (!inside(x, z)) continue;
      const big = rnd() < .3, w = big ? .2 + rnd() * .06 : .12 + rnd() * .06, d = w * (.75 + rnd() * .35);
      if (placed.some(p => Math.hypot(p.x - x, p.z - z) < (p.w + w) * .8)) continue;
      const R = Math.hypot(w, d) * .55, hs = [0, 1, 2, 3, 4, 5, 6, 7].map(k => groundAt(x + Math.cos(k * .785) * R, z + Math.sin(k * .785) * R)).concat(groundAt(x, z)), hi = Math.max(...hs), lo = Math.min(...hs), y = hi - (hi - lo) * .3, drop = y - lo + .02;   // cut a little into the uphill side, a short stone footing on the downhill side
      if (hi - lo > .13) continue;   // too steep for a house
      const b = building(w, d, big ? 2 : 1, !big && rnd() < .2, drop); b.position.set(x, y + .002, z); b.rotation.y = .35 + (rnd() < .5 ? 0 : Math.PI / 2) + (rnd() - .5) * .25; scene.add(b); placed.push({ x, z, w }); }
    console.info('[map] dzong village', placed.length); }

  // ── experiment_1: the reservoir fills up to the dam's crest (user, 2026-12-11): a still water plane at crest height, only on the upstream side;
  //    the valley walls hide it where they rise above it, so the shore is wherever the ground meets that level ──
  { const dm = marks.get('dam'); if (dm) { let LV = 3.345, UP = new THREE.Vector2(.34, -.94).normalize(), C = new THREE.Vector2(dm.center.x, dm.center.z); const R = 5.5;
    // the line of the dam comes from its crest deck: its long axis across the gorge; water stands on the upstream side of the deck's upstream edge
    let deck; dm.root.traverse(o => { if (o.name === 'crest_deck') deck = o; });
    if (deck) { deck.updateWorldMatrix(true, false); const pa = deck.geometry.attributes.position, V = new THREE.Vector3(), pts = [];
      for (let i = 0; i < pa.count; i++) { V.fromBufferAttribute(pa, i).applyMatrix4(deck.matrixWorld); pts.push([V.x, V.z]); LV = Math.max(LV - 1e9, V.y); }
      LV = Math.max(...Array.from({ length: pa.count }, (_, i) => V.fromBufferAttribute(pa, i).applyMatrix4(deck.matrixWorld).y)) - .02;
      const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, mz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of pts) { sxx += (x - mx) ** 2; szz += (z - mz) ** 2; sxz += (x - mx) * (z - mz); }
      const ang = .5 * Math.atan2(2 * sxz, sxx - szz), ax = new THREE.Vector2(Math.cos(ang), Math.sin(ang)), nrm = new THREE.Vector2(-ax.y, ax.x); if (nrm.dot(UP) < 0) nrm.negate();
      const edge = Math.max(...pts.map(([x, z]) => (x - mx) * nrm.x + (z - mz) * nrm.y)); UP = nrm; C = new THREE.Vector2(mx - nrm.x * .02, mz - nrm.y * .02); console.info('[map] reservoir axis', ang.toFixed(3), 'edge', edge.toFixed(3)); }   // the water meets the deck along its middle, under it
    const rm = new THREE.MeshStandardMaterial({ color: 0x163a3a, roughness: .12, metalness: .1, transparent: true, opacity: .94 });
    rm.onBeforeCompile = sh => { sh.uniforms.uC = { value: C }; sh.uniforms.uUp = { value: UP }; sh.uniforms.uSunR = { value: SUN_DIR }; sh.uniforms.uT = flow;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW; uniform vec2 uC, uUp; uniform vec3 uSunR; uniform float uT;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (dot(vRW.xz - uC, uUp) < 0.) discard;   // only behind the dam')
        .replace('#include <opaque_fragment>', `{ vec3 vd = normalize(vRW - cameraPosition); float fr = pow(1. - abs(vd.y), 4.);
          vec2 q = vRW.xz * 9. + uT * vec2(.05, .08); float rp = sin(q.x * 3.1 + sin(q.y * 2.3)) * sin(q.y * 2.7 + sin(q.x * 1.7)) * .5;
          float gl = pow(max(dot(normalize(reflect(vd, normalize(vec3(rp * .2, 1., rp * .2)))), uSunR), 0.), 80.);
          outgoingLight = mix(vec3(.014, .042, .040), vec3(.42, .50, .55), .06 + .6 * fr) + vec3(1., .9, .7) * gl * 1.2; }
        #include <opaque_fragment>`); };
    underClouds(rm);
    const rv = new THREE.Mesh(new THREE.CircleGeometry(R, 64), rm); rv.rotation.x = -Math.PI / 2; rv.position.set(C.x + UP.x * R * .8, LV, C.y + UP.y * R * .8); rv.receiveShadow = true; rv.renderOrder = 1; scene.add(rv); } }

  // ── experiment_1: morning mist: faint flat wisps lying low over the valley floor and rivers, drifting; seen from mid heights only ──
  const mists = []; { const c = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), g = c.getContext('2d'); let rs = 29; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 60; k++) { const x = 40 + rnd() * 176, y = 40 + rnd() * 48, r = 14 + rnd() * 26; g.save(); g.translate(x, y); g.scale(1.8, 1); const rg = g.createRadialGradient(0, 0, 0, 0, 0, r);
      rg.addColorStop(0, 'rgba(255,255,255,.09)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }
    const tex = new THREE.CanvasTexture(c), geo = new THREE.PlaneGeometry(1, .5).rotateX(-Math.PI / 2);
    for (let i = 0; i < 34; i++) { const x = -48 + rnd() * 96, z = -14 + rnd() * 36, y = groundAt(x, z); if (y > 3 || [...marks.values()].some(k => Math.hypot(x - k.center.x, z - k.center.z) < k.radius + 8)) { i--; continue; }   // only over low ground, and well clear of the landmarks (a wisp must never lie across a building)
      const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, color: 0xfbf1e0, toneMapped: false }), o = new THREE.Mesh(geo, m), w = 4 + rnd() * 7;
      o.scale.set(w, 1, w); o.rotation.y = (rnd() - .5) * .8; o.position.set(x, y + .18 + rnd() * .25, z); o.renderOrder = 2; scene.add(o); mists.push({ o, m, a: .45 + rnd() * .45, sp: .05 + rnd() * .06, x0: x }); } }
  function mist(now) { const k = THREE.MathUtils.smoothstep(cam.dist, 9, 22) * (1 - THREE.MathUtils.smoothstep(cam.dist, 90, 170)) * THREE.MathUtils.smoothstep(cam.el, 24, 40);   // seen edge-on from a low camera a flat wisp turns into a pale sheet: it fades out before that
    for (const q of mists) { q.o.visible = k > .01; q.m.opacity = q.a * k * (.75 + .25 * Math.sin(now * .13 + q.x0)); q.o.position.x = q.x0 + Math.sin(now * q.sp * .2 + q.x0) * 1.5; } }

  // ── trees: single trees with full leafy crowns, built here (six shapes, each near and far) and set out over the forest the way woodland grows: thick in
  //    the valleys, thin on steep ground and high up, shrubs under and beside the trees, the odd big old one, each kind and the autumn colours in loose
  //    patches. trees.bin says where forest stands (one entry per clump). Ground shadows are baked. ──
  const chunks = [], CHUNK = 8, NEAR_R = LITE ? 3.5 : 7, NEAR_DIST = LITE ? 30 : 48;
  { const rnd32 = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    // one image: three kinds of leaf cluster (round, pointed, fine) and a plain square for the wood
    const cv = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), g = cv.getContext('2d'), ar = rnd32(7);
    const cluster = (cx, cy, n, draw) => { for (let i = 0; i < n; i++) { const a = ar() * 6.283, r = Math.sqrt(ar()) * 100, L = Math.round(105 + 150 * (i / n) * (.6 + .4 * ar()));
      g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(ar() * 6.283); g.fillStyle = `rgb(${L},${L},${Math.round(L * .86)})`; draw(); g.restore(); } };
    cluster(128, 128, 90, () => { g.beginPath(); g.ellipse(0, 0, 15, 9, 0, 0, 6.283); g.fill(); });
    cluster(384, 128, 110, () => { g.beginPath(); g.moveTo(-17, 0); g.quadraticCurveTo(0, -8, 17, 0); g.quadraticCurveTo(0, 8, -17, 0); g.fill(); });
    cluster(128, 384, 260, () => { g.beginPath(); g.ellipse(0, 0, 7, 3.6, 0, 0, 6.283); g.fill(); });
    g.fillStyle = '#fff'; g.fillRect(272, 272, 224, 224);
    const atlas = new THREE.CanvasTexture(cv); atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;
    const tmat = new THREE.MeshStandardMaterial({ map: atlas, alphaTest: .4, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, roughness: .9 });
    tmat.onBeforeCompile = sh => {   // the tint colours the leaves, not the wood; a crown is lit as one rounded mass, so the back of a leaf card is not flipped dark
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLeaf;').replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\nvColor *= mix(vec3(1.), instanceColor, aLeaf);\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'));
      // experiment_1: sunlight glows through the leaves (bright yellow-green against the sun) and the sunny side of a crown warms
      sh.uniforms.uSunT = { value: SUN_DIR };
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uSunT;\nvoid main() {').replace('#include <opaque_fragment>', `{
        vec3 vd_ = normalize(vWP - cameraPosition); float back_ = pow(max(dot(vd_, uSunT), 0.), 3.), side_ = max(dot(normal, normalize((viewMatrix * vec4(uSunT, 0.)).xyz)), 0.);
        outgoingLight += diffuseColor.rgb * (vec3(1.1, 1.05, .45) * back_ * .55 + vec3(.18, .14, .05) * side_); }
        #include <opaque_fragment>`); };
    underClouds(tmat, true);
    const tdepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: atlas, alphaTest: .4 });
    const B = (x, y, z, rx, ry, rz) => ({ c: new THREE.Vector3(x, y, z), r: new THREE.Vector3(rx, ry, rz) });
    const SPECS = [   // drawn 1 high; h is the usual height on the map
      { cell: 0, h: .50, cards: 22, trunk: [.36, .05], blobs: [B(0, .62, 0, .34, .26, .34), B(.24, .56, .05, .26, .22, .26), B(-.2, .58, .16, .26, .22, .26), B(-.08, .55, -.25, .26, .22, .26), B(.12, .72, -.12, .24, .2, .24), B(-.1, .78, .08, .24, .2, .24), B(0, .86, 0, .2, .16, .2)] },   // broad, oak-like
      { cell: 1, h: .64, cards: 20, trunk: [.3, .035], blobs: [B(0, .42, 0, .17, .16, .17), B(.03, .57, -.02, .19, .17, .19), B(-.02, .72, .02, .17, .16, .17), B(0, .85, 0, .13, .14, .13), B(0, .95, 0, .08, .08, .08)] },   // tall and narrow
      { cell: 0, h: .30, cards: 20, trunk: [.2, .05], blobs: [B(.15, .5, 0, .3, .28, .3), B(-.14, .52, .1, .3, .28, .3), B(0, .5, -.16, .3, .28, .3), B(0, .72, 0, .26, .24, .26)] },   // small and round
      { cell: 2, h: .20, cards: 18, stems: true, trunk: [0, .06], blobs: [B(.3, .55, .1, .3, .26, .3), B(-.28, .6, .12, .3, .26, .3), B(0, .7, -.3, .3, .26, .3), B(0, .5, 0, .3, .25, .3)] },   // shrub on several stems
      { cell: 1, h: .46, cards: 12, limbs: true, trunk: [.5, .04], blobs: [B(.26, .66, 0, .17, .14, .17), B(-.22, .72, .12, .17, .14, .17), B(-.05, .6, -.26, .16, .13, .16), B(.06, .88, .04, .18, .15, .18), B(.15, .76, .2, .14, .12, .14)] },   // open, its branches showing
      { cell: 2, h: .46, cards: 20, limbs: true, trunk: [.55, .045], blobs: [B(0, .8, 0, .3, .11, .3), B(.3, .74, .05, .26, .1, .26), B(-.28, .76, .1, .26, .1, .26), B(-.05, .74, -.3, .26, .1, .26), B(.1, .72, .3, .24, .1, .24)] } ];   // flat, spreading
    function build(sp, k, lo) { const r = rnd32(k * 101 + 5), pos = [], nor = [], col = [], uv = [], lf = [], idx = [], A = new THREE.Vector3(), T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), N = new THREE.Vector3(), P = new THREE.Vector3();
      const vert = (p, n, c, u, v, l) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c[0], c[1], c[2]); uv.push(u, v); lf.push(l); return pos.length / 3 - 1; };
      const limb = (a, b, ra, rb, sides) => { const ax = A.copy(b).sub(a).normalize(); T1.set(1, 0, 0).cross(ax); if (T1.lengthSq() < .01) T1.set(0, 0, 1).cross(ax); T1.normalize(); T2.copy(ax).cross(T1); const base = pos.length / 3, c = .8 + r() * .3;
        for (let e = 0; e < 2; e++) for (let i = 0; i < sides; i++) { const t = i / sides * 6.283; N.copy(T1).multiplyScalar(Math.cos(t)).addScaledVector(T2, Math.sin(t)); P.copy(e ? b : a).addScaledVector(N, e ? rb : ra); vert(P, N, [.30 * c, .22 * c, .16 * c], .75, .75, 0); }
        for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; idx.push(base + i, base + j, base + sides + j, base + i, base + sides + j, base + sides + i); } };
      const top = new THREE.Vector3(0, sp.trunk[0], 0), O = new THREE.Vector3(), sides = lo ? 3 : 6;
      if (sp.trunk[0]) limb(O, top, sp.trunk[1], sp.trunk[1] * .6, sides);
      if (sp.stems || sp.limbs) for (const b of sp.blobs) limb(sp.stems ? O : top, b.c, sp.trunk[1] * (sp.stems ? .45 : .4), sp.trunk[1] * .2, lo ? 3 : 4);
      const u0 = (sp.cell % 2) * .5, v0 = (sp.cell >> 1) * .5, mid = new THREE.Vector3(0, .6, 0), D = new THREE.Vector3(), C = new THREE.Vector3(), n = lo ? 4 : sp.cards;
      for (const b of sp.blobs) for (let i = 0; i < n; i++) {
        D.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); if (D.y < -.35) D.y *= -.5; const out = .7 + .3 * r(); C.copy(D).multiply(b.r).multiplyScalar(out).add(b.c);
        const half = (b.r.x + b.r.z) / 2 * (lo ? .95 : .5 * (.8 + .4 * r()));
        N.set(r() - .5, r() - .5, r() - .5).multiplyScalar(1.2).add(D).normalize(); T1.set(r() - .5, r() - .5, r() - .5).cross(N).normalize(); T2.copy(N).cross(T1);
        N.copy(C).sub(mid).normalize().multiplyScalar(.65).add(A.set(0, .35, 0)).normalize();                       // lit as part of the whole crown
        const ao = (.5 + .5 * out) * (.62 + .38 * THREE.MathUtils.clamp((C.y - .35) / .55, 0, 1)), cc = [ao, ao, ao], base = pos.length / 3, fl = r() < .5;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { P.copy(C).addScaledVector(T1, x * half).addScaledVector(T2, y * half); vert(P, N, cc, u0 + .01 + ((fl ? -x : x) + 1) * .24, v0 + .01 + (y + 1) * .24, 1); });
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('aLeaf', new THREE.Float32BufferAttribute(lf, 1)); geo.setIndex(idx); return geo; }
    const geos = SPECS.map((sp, k) => ({ hi: build(sp, k, false), lo: build(sp, k, true) }));
    // where each tree stands
    const hsh = (i, j) => { const t = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return t - Math.floor(t); };
    const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz); return (hsh(i, j) * (1 - sx) + hsh(i + 1, j) * sx) * (1 - sz) + (hsh(i, j + 1) * (1 - sx) + hsh(i + 1, j + 1) * sx) * sz; };
    const GREEN = [[.16, .28, .10], [.22, .36, .13], [.30, .36, .14], [.28, .44, .16], [.14, .27, .15], [.12, .24, .17], [.34, .42, .15]],   /* experiment_1: + a blue-green and an olive */ WARM = [[.42, .14, .07], [.50, .22, .08], [.62, .42, .08], [.45, .47, .12]];
    const extra = hamlets.flatMap((h, i) => [0, 1, 2].flatMap(k => { const a = i * 2.4 + k * 2.1, d = .32 + (i * 7 + k * 3) % 5 * .05; return [h.x + Math.cos(a) * d, 0, h.z + Math.sin(a) * d, 0, .34, 9]; }));   // kind 9: a village tree   // experiment_1: a few trees round each house
    const t = Float32Array.from([...new Float32Array(treeBuf), ...extra]), n = t.length / 6, px = groundPx(), lms = [...marks.values()], cells = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(); let total = 0;
    for (let i = 0; i < n; i++) { const o = i * 6, r = rnd32(i * 7919 + 13), ssc = t[o + 4] / .58, main = 1 + Math.floor(vn(t[o] / 6, t[o + 2] / 6) * 3.4 + r() * .8), under = r() < .55 ? (r() < .3 ? 2 : 1) : 0;
      for (let k = 0; k < main + under; k++) { const shrub = k >= main, a = r() * 6.283, d = Math.sqrt(r()) * .42 * ssc * (shrub ? 1.25 : 1), x = t[o] + Math.cos(a) * d, z = t[o + 2] + Math.sin(a) * d, r1 = r(), r2 = r(), r3 = r(), r4 = r(), r5 = r(), r6 = r(), r7 = r();
        const u = (x - PX0) / PSX, w = (z - PZ0) / PSZ; if (u < .005 || u > .995 || w < .005 || w > .995) continue;
        const q = (Math.floor(w * 960) * 2048 + Math.floor(u * 2048)) * 4; if (px[q + 2] > px[q] + 10) continue;                                   // not in the water
        const y = groundAt(x, z), slope = Math.hypot(groundAt(x + .08, z) - y, groundAt(x, z + .08) - y) / .08; if (slope > 1.6 && r1 < .75) continue;   // cliffs stay mostly bare
        if (lms.some(m => Math.hypot(x - m.center.x, z - m.center.z) < m.radius * .55)) continue;
        if (hamlets.some(h => Math.abs(x - h.x) < h.r && Math.abs(z - h.z) < h.r)) continue;   // experiment_1: the villages' plots stay clear
        const high = THREE.MathUtils.smoothstep(y, 3, 6.5), wt = [3, 1 + 2 * high, 2, 0, .6 + 1.5 * high, 1.2 * (1 - high)]; wt[[0, 1, 2, 4, 5][Math.floor(vn(x / 9 + 31, z / 9 + 17) * 5) % 5]] *= 3;   // each kind has its own patches
        let kind = 3; if (!shrub || r2 < .3) { let s = r3 * wt.reduce((p, c) => p + c, 0); kind = wt.findIndex(v => (s -= v) < 0); if (kind < 0) kind = 0; if (shrub) kind = 2; }
        const hgt = SPECS[kind].h * (.75 + .5 * r4) * (1 - .3 * high) * (.6 + .4 * ssc) * (r5 < .04 ? 1.45 : 1) * (shrub && kind === 2 ? .7 : 1) * (t[o + 5] === 9 ? .42 : 1), wd = hgt * (.85 + .3 * r6);
        const warm = (vn(x / 7 + 90, z / 7 + 40) > .72 - .05 * high && r7 < .75) || r7 > .98, pal = warm ? WARM[kind === 1 ? 2 : kind === 3 ? 2 + (r2 < .5) : Math.floor(r2 * 4)] : GREEN[Math.floor(r2 * GREEN.length)], j = .82 + .36 * r3;
        const key = Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK), c = cells.get(key) || cells.set(key, SPECS.map(() => ({ m: [], c: [] }))).get(key);
        M.compose(P.set(x, y - .01, z), Q.setFromEuler(E.set((r1 - .5) * .14, a * 3.1, (r4 - .5) * .14)), S.set(wd, hgt, wd)); c[kind].m.push(...M.elements); c[kind].c.push(pal[0] * j, pal[1] * j * (.95 + .1 * r5), pal[2] * j); total++; } }
    // experiment_1: undergrowth: clumps of mixed broad-leaved plants (split monstera leaves, long banana blades, red cordyline spikes, ferny yellow-green)
    //   under some of the trees, and in a band along the forest edge around the chorten's clearing (user's marks, 2026-12-11)
    { const cv = Object.assign(document.createElement('canvas'), { width: 1024, height: 256 }), g = cv.getContext('2d'), pr = rnd32(99);
      const leaf = (x, y, a, L, W, col, split) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0);
        g.bezierCurveTo(W, -L * .25, W * .8, -L * .85, 0, -L); g.bezierCurveTo(-W * .8, -L * .85, -W, -L * .25, 0, 0); g.fill();
        g.strokeStyle = 'rgba(255,255,230,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L * .95); g.stroke();
        if (split) { g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; for (let k = .25; k < .9; k += .14) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * W * .35, -L * k); g.lineTo(sd * W * 1.1, -L * (k + .08)); g.stroke(); } }
        g.restore(); };
      const greens = ['#3f7a35', '#2f6a3a', '#5b8f3a', '#4a8a4c', '#26502c', '#6fa043'];
      for (let c = 0; c < 4; c++) { const ox = c * 256 + 128, oy = 250;
        for (let i = 0; i < 26; i++) { const a = (pr() - .5) * 2.4, L = 70 + pr() * 120, gcol = greens[Math.floor(pr() * greens.length)];
          if (c === 0) leaf(ox + (pr() - .5) * 40, oy, a, L, L * .5, gcol, true);                          // monstera: wide and split
          else if (c === 1) leaf(ox + (pr() - .5) * 30, oy, a * .7, L * 1.2, L * .18, gcol, false);          // banana / strap leaves
          else if (c === 2) leaf(ox + (pr() - .5) * 30, oy, a * .8, L * .9, 9, pr() < .7 ? ['#8a2140', '#a3304e', '#6e1a35'][i % 3] : '#3f6a30', false);   // red cordyline spikes
          else { for (let k = 0; k < 3; k++) leaf(ox + (pr() - .5) * 90, oy - pr() * 40, a, L * .45, L * .2, ['#9bbd3c', '#b5c94a', '#7ea83a'][k], false); } } }   // small yellow-green
      const ptex = new THREE.CanvasTexture(cv); ptex.colorSpace = THREE.SRGBColorSpace; ptex.anisotropy = 4;
      const pmat = new THREE.MeshStandardMaterial({ map: ptex, alphaTest: .45, side: THREE.DoubleSide, roughness: .8 }); underClouds(pmat, true);
      const geos = [0, 1, 2, 3].map(c => { const parts = [0, 1, 2].map(k => { const q = new THREE.PlaneGeometry(1, 1); q.translate(0, .5, 0); q.rotateY(k * Math.PI / 3);
          const uv = q.attributes.uv; for (let v = 0; v < uv.count; v++) uv.setX(v, (c + uv.getX(v)) / 4); return q; });
        const out = new THREE.BufferGeometry(), pos = [], nor = [], uv = [], idx = []; for (const q of parts) { const b = pos.length / 3; pos.push(...q.attributes.position.array); nor.push(...[...q.attributes.position.array].map((_, i) => i % 3 === 1 ? 1 : 0)); uv.push(...q.attributes.uv.array); idx.push(...[...q.index.array].map(v => v + b)); }
        out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); out.setIndex(idx); return out; });
      const spots = [], pr2 = rnd32(311), ok = (x, z) => { const u = (x - PX0) / PSX, w = (z - PZ0) / PSZ; if (u < .005 || u > .995 || w < .005 || w > .995) return false; const q = (Math.floor(w * 960) * 2048 + Math.floor(u * 2048)) * 4; return !(px[q + 2] > px[q] + 10) && !lms.some(m => Math.hypot(x - m.center.x, z - m.center.z) < m.radius * .5); };
      for (let i = 0; i < n; i++) if (pr2() < .16) { const o = i * 6; for (let k = 0, m = 4 + Math.floor(pr2() * 5); k < m; k++) { const a = pr2() * 6.283, d = .02 + pr2() * .08; spots.push([t[o] + Math.cos(a) * d, t[o + 2] + Math.sin(a) * d, 1]); } }
      const ch = marks.get('chorten'); if (ch) for (let i = 0; i < 110; i++) { const a = pr2() * 6.283, d = ch.radius * (2.1 + pr2() * 1.3), cx = ch.center.x + Math.cos(a) * d, cz = ch.center.z + Math.sin(a) * d;   // clumps, not confetti
        for (let k = 0, m = 6 + Math.floor(pr2() * 7); k < m; k++) { const b = pr2() * 6.283, e = Math.sqrt(pr2()) * .07; spots.push([cx + Math.cos(b) * e, cz + Math.sin(b) * e, 1.2]); } }
      const per = [[], [], [], []]; for (const s of spots) if (ok(s[0], s[1])) per[Math.floor(pr2() * 4)].push(s);
      const PM = new THREE.Matrix4(), PQ = new THREE.Quaternion(), PE = new THREE.Euler(), PP = new THREE.Vector3(), PS = new THREE.Vector3(), PC = new THREE.Color();
      per.forEach((list, c) => { const im = new THREE.InstancedMesh(geos[c], pmat, list.length);
        list.forEach(([x, z, k], i) => { const h = (.05 + pr2() * .07) * k * (c === 1 ? 1.4 : 1); im.setMatrixAt(i, PM.compose(PP.set(x, groundAt(x, z) - .004, z), PQ.setFromEuler(PE.set(0, pr2() * 6.283, 0)), PS.set(h * 1.2, h, h * 1.2)));
          const j = .75 + pr2() * .4; im.setColorAt(i, PC.setRGB(j, j, j)); });
        im.receiveShadow = true; scene.add(im); });
      console.info('[map] undergrowth', per.reduce((s, l) => s + l.length, 0)); }
    for (const [key, kinds] of cells) { const [ix, iz] = key.split(',').map(Number), ch = { x: (ix + .5) * CHUNK, z: (iz + .5) * CHUNK, hi: [], lo: [] }; chunks.push(ch);
      kinds.forEach((kd, k) => { const cnt = kd.c.length / 3; if (!cnt) return; const im0 = new THREE.InstancedBufferAttribute(new Float32Array(kd.m), 16), ic0 = new THREE.InstancedBufferAttribute(new Float32Array(kd.c), 3);
        for (const lod of ['hi', 'lo']) { const im = new THREE.InstancedMesh(geos[k][lod], tmat, cnt); im.instanceMatrix = im0; im.instanceColor = ic0; im.computeBoundingSphere();
          im.customDepthMaterial = tdepth; im.castShadow = lod === 'hi'; im.receiveShadow = true; im.visible = lod === 'lo'; scene.add(im); ch[lod].push(im); } }); }
    console.info('[map] trees', total, 'in', chunks.length, 'chunks'); }
  function lodTrees() { const close = cam.dist < NEAR_DIST;
    for (const c of chunks) { const hi = close && Math.hypot(c.x - cam.tx, c.z - cam.tz) < NEAR_R + CHUNK * .71;
      if (c.on !== hi) { c.on = hi; lodFlip = true; for (const m of c.hi) m.visible = hi; for (const m of c.lo) m.visible = !hi; } } }

  // ── white birds: small flocks wheel slowly over some of the landmarks and drift across the valley, a few slow wingbeats and then a glide ──
  const BIRDS = [], birdIM = (() => { const N = 46, W = .15;   // W: half a wingspan on the map
    const pos = [-W, 0, -.02, 0, 0, -.05, 0, 0, .05,  W, 0, -.02, 0, 0, .05, 0, 0, -.05,  0, .006, -.09, -.02, 0, 0, .02, 0, 0,  0, .006, .1, .02, 0, 0, -.02, 0, 0];   // two wings, a body
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const ph = new Float32Array(N);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(.97, .97, .95), side: THREE.DoubleSide, toneMapped: false });
    mat.onBeforeCompile = sh => { sh.uniforms.uTime = flow; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute float aPh;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float t_ = uTime * 2.6 + aPh * 6.283, beat = smoothstep(-.2, .5, sin(uTime * .35 + aPh * 17.));          // flaps for a while, then holds its wings out
        transformed.y += abs(position.x) * (sin(t_) * .75 * beat + .12);`); };
    const im = new THREE.InstancedMesh(geo, mat, N); im.frustumCulled = false; scene.add(im);
    const lms = [...marks.values()], hs = (i, k) => { const t = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return t - Math.floor(t); };
    for (let i = 0; i < N; i++) { const f = Math.floor(i / 8), m = f < 4 && lms.length ? lms[(f * 2) % lms.length] : null; ph[i] = hs(i, 9);   // flocks of eight: four over landmarks, the rest roam
      BIRDS.push(m ? { cx: m.center.x, cz: m.center.z, rx: Math.min(m.radius, 3) * .9 + 1.2 + hs(f, 1) * 1.5, rz: Math.min(m.radius, 3) * .7 + 1 + hs(f, 2), h: m.center.y + Math.min(m.radius * .5, 1.6) + .9, sp: (.05 + hs(f, 3) * .03) * (f % 2 ? 1 : -1), a0: hs(f, 4) * 6.283 + i % 8 * .16, dr: hs(i, 5) - .5, dh: hs(i, 6) * .5 }
        : { cx: -20 + hs(f, 1) * 40, cz: -8 + hs(f, 2) * 18, rx: 14 + hs(f, 3) * 10, rz: 6 + hs(f, 4) * 5, h: 3.2 + hs(f, 5) * 1.8, sp: (.022 + hs(f, 6) * .012) * (f % 2 ? 1 : -1), a0: hs(f, 7) * 6.283 + i % 8 * .035, dr: (hs(i, 5) - .5) * 1.6, dh: hs(i, 6) * .7 }); }
    geo.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1)); return im; })();
  const bM = new THREE.Matrix4(), bP = new THREE.Vector3(), bQ = new THREE.Quaternion(), bE = new THREE.Euler(0, 0, 0, 'YXZ'), bS = new THREE.Vector3(1, 1, 1);
  function flyBirds(now) { birdIM.visible = cam.dist < 130; if (!birdIM.visible) return;
    BIRDS.forEach((b, i) => { const a = b.a0 + now * b.sp, ca = Math.cos(a), sa = Math.sin(a), vx = -sa * b.rx * b.sp, vz = ca * b.rz * b.sp;
      bP.set(b.cx + ca * (b.rx + b.dr), b.h + b.dh + Math.sin(now * .21 + i) * .12, b.cz + sa * (b.rz + b.dr));
      birdIM.setMatrixAt(i, bM.compose(bP, bQ.setFromEuler(bE.set(0, Math.atan2(vx, vz), -Math.sign(b.sp) * .3)), bS)); });   // nose along its path, banked into the turn
    birdIM.instanceMatrix.needsUpdate = true; }

  // ── camera ─────────────────────────────────────────────────────────────────
  /** the approved views, at the page's 30° lens: home = the sky over Gelephu (CAM_Sky), country = the same from further up */
  const sky = meta.cams.CAM_Sky, k30 = Math.tan(sky.fov * D2R / 2) / Math.tan(15 * D2R);
  const views = { home: { tx: -5.61, ty: 1, tz: 1.92, az: 150.6, el: 61.9, dist: 99.6, fov: 30 },   /* experiment_1: the opening view the user framed, 2026-12-11 (fitted to their screenshot) */ country: { ...sky, az: 180, el: 42, dist: sky.dist * k30 * 2.1, fov: 30 } };
  const cam = { ...views.home };
  const T = new THREE.Vector3(), dir = new THREE.Vector3();
  const ST = new THREE.Vector3();
  function applyCam() {
    const a = cam.az * D2R, e = cam.el * D2R;
    T.set(cam.tx, cam.ty, cam.tz); dir.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    camera.position.copy(T).addScaledVector(dir, cam.dist); camera.lookAt(T);
    if (camera.fov !== cam.fov) camera.fov = cam.fov;
    camera.near = Math.max(0.05, cam.dist * 0.04); camera.updateProjectionMatrix();
    // fog keeps the far country soft; it pulls in as we get close (the haze of a real descent)
    scene.fog.near = Math.max(4, cam.dist * 1.1); scene.fog.far = Math.max(60, cam.dist * 7 + 120);   // experiment_1: aerial haze, the far land fades into the air   // light: the render keeps its far mountains crisp
    // the sun's shadow box follows what we're looking at
    const r = Math.min(200, 6 * 2 ** Math.ceil(Math.log2(Math.max(1, cam.dist * 1.1 / 6)))), sc = sun.shadow.camera, q = r / 256;   // in steps, on a grid: shadows don't crawl as the view moves
    ST.set(Math.round(T.x / q) * q, T.y, Math.round(T.z / q) * q); sun.position.copy(ST).addScaledVector(SUN_DIR, r * 3); sun.target.position.copy(ST);
    if (sc.right !== r) { sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 0.1; sc.far = r * 6; sc.updateProjectionMatrix(); }
  }

  // ── input (experiment_1, 2026-12-13): drag slides the map and it glides to rest; right-drag / shift-drag (or a two-finger twist) turns it;
  //    wheel / pinch zooms only a little either side of the opening view; the map cannot be slid away. Click a landmark model to go in. ──
  let running = false, interactive = false, onPick = null, onUser = null, drag = null, moved = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hit = e => { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(pickables, false)[0]; return h?.object.userData.lm ?? null; };
  const el = renderer.domElement;
  el.addEventListener('contextmenu', e => e.preventDefault());
  const H0 = views.home, baseDist = () => H0.dist * Math.max(1, 1.5 / (innerWidth / innerHeight));   // the same fit the director uses for the opening view
  // every gesture moves a goal, and the camera eases after it (soft start, soft stop) instead of jumping with the hand
  const goal = { tx: 0, tz: 0, az: 0, el: 0, dist: 0, on: false, t: 0 }, GK = ['tx', 'tz', 'az', 'el', 'dist'];
  const chase = now => { if (!goal.on || !interactive) { goal.on = false; return; }
    const k = 1 - Math.exp(-Math.min(.05, Math.max(0, (now - goal.t) / 1000)) * 2.4); goal.t = now; let rest = 0;
    for (const n of GK) { const d = goal[n] - cam[n]; cam[n] += d * k; rest += Math.abs(d) / (n === 'dist' ? 40 : n === 'az' || n === 'el' ? 20 : 4); }
    if (rest < .0006 && !drag) { for (const n of GK) cam[n] = goal[n]; goal.on = false; return; } requestAnimationFrame(chase); };
  const wake = () => { if (goal.on) return; spin?.kill(); for (const n of GK) goal[n] = cam[n]; goal.on = true; goal.t = performance.now(); requestAnimationFrame(chase); };
  const zoomTo = d => { const b = baseDist(); goal.dist = Math.min(b * 1.15, Math.max(b * .72, d)); };
  const turn = (dAz, dEl) => { goal.az += dAz; goal.el = Math.min(H0.el + 14, Math.max(H0.el - 22, goal.el + dEl)); };
  const slide = (dx, dy) => { const k = goal.dist * 0.0008, a = goal.az * D2R;   // a little under 1:1 with the pointer: slow and heavy, the camera drifts after the hand
    goal.tx = Math.min(H0.tx + 10, Math.max(H0.tx - 10, goal.tx - (Math.cos(a) * dx - Math.sin(a) * dy) * k));
    goal.tz = Math.min(H0.tz + 6, Math.max(H0.tz - 6, goal.tz - (Math.sin(a) * dx + Math.cos(a) * dy) * k)); };
  // map cursor: a white dot in a soft ring; the dot shrinks a little while dragging
  const curSvg = (px, tuck) => {
    return `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='${px}' height='${px}' viewBox='0 0 48 48'><circle cx='24' cy='24' r='12.2' fill='white' fill-opacity='.18' stroke='%23000' stroke-opacity='.22' stroke-width='3.4'/><circle cx='24' cy='24' r='${tuck ? 8.4 : 9.6}' fill='white'/>`
      + `</svg>")`; };
  const cursorOf = tuck => [`${curSvg(40, tuck)} 20 20, grab`, `-webkit-image-set(${curSvg(40, tuck)} 1x, ${curSvg(80, tuck)} 2x) 20 20, grab`];
  const CUR = cursorOf(false), CUR_DOWN = cursorOf(true);
  const setCur = c => { if (typeof c === 'string') { el.style.cursor = c; return; } el.style.cursor = c[0]; el.style.cursor = c[1]; };   // the sharp (2x) version where the browser supports it
  el.style.touchAction = 'none'; const pts = new Map(); let pinch = null;
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, ang: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX) }; };
  el.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); pinch = pts.size === 2 ? two() : null; });
  for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, e => { pts.delete(e.pointerId); pinch = null;
    const r = pts.values().next().value; if (r && drag) { drag.x = r.clientX; drag.y = r.clientY; } if (ev === 'pointercancel' && !pts.size) drag = null; }, true);
  el.addEventListener('pointerdown', e => { if (!interactive) return; drag = { x: e.clientX, y: e.clientY, turn: e.button === 2 || e.shiftKey }; moved = 0; wake(); el.setPointerCapture(e.pointerId); onUser?.(); });
  el.addEventListener('pointermove', e => {
    if (!interactive) return;
    if (!drag) { setCur(hit(e) ? 'pointer' : CUR); return; }
    onUser?.();
    if (pts.has(e.pointerId)) pts.set(e.pointerId, e);
    if (pinch && pts.size === 2) { const n = two(); let da = (n.ang - pinch.ang) / D2R; if (da > 180) da -= 360; if (da < -180) da += 360; moved += 99;
      zoomTo(goal.dist * pinch.d / n.d); turn(-da, 0); pinch = n; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    setCur(CUR_DOWN);
    if (drag.turn) turn(-dx * 0.11, dy * 0.09); else slide(dx, dy);
  });
  el.addEventListener('pointerup', e => { const was = drag; drag = null; if (!interactive || !was) return; setCur(CUR);
    if (moved < 6) { const k = hit(e); if (k) { goal.on = false; onPick?.(k); } } });
  el.addEventListener('wheel', e => { if (!interactive) return; e.preventDefault(); onUser?.(); wake(); zoomTo(goal.dist * Math.exp(e.deltaY * 0.00045)); }, { passive: false });

  // the miniature lens: a sharp band across the middle, the near and far ground soft; it fades out on a dive
  renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();   // the window may have been resized or turned during the download
  const lens = createTiltShift(renderer, scene, camera, { focus: .45, maxPx: 3.4, grade: true, bloom: !LITE });   // experiment_1: photographic grade, soft glow
  addEventListener('resize', () => { renderer.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1.5 : 2)); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); lens.resize(); });   // (no frame drawn here while the map is stopped: it is hidden then)
  let lastT = performance.now() / 1000;
  // the 4096² shadow map: the sun and almost everything that casts are still, so it is redrawn every frame only while something that matters is
  // changing (the view is low and close, the sun or its box moved, a tree chunk switched detail); otherwise every 6th frame, which keeps the
  // herd's tiny shadow walking with it. Same shadows, a fraction of the draw calls.
  const SP = new THREE.Vector3(1e9, 0, 0); let sN = 0, lodFlip = false;
  function shadowTick() { const moved = !SP.equals(sun.position); if (moved) SP.copy(sun.position);
    if (moved || lodFlip || cam.dist < 80 || ++sN % 6 === 0) renderer.shadowMap.needsUpdate = true; lodFlip = false; }
  function frame() { applyCam(); lodTrees(); shadowTick(); grassTick(); flyBirds(performance.now() / 1000); const now = performance.now() / 1000; weather(Math.min(.1, now - lastT)); lastT = now; walkHerd(now); mist(now); titleTick(); compassTick(); flow.value = now; far.value = THREE.MathUtils.smoothstep(cam.dist, 30, 80); sway.value = 1 - THREE.MathUtils.smoothstep(cam.dist, 20, 45); lens.setStrength(THREE.MathUtils.smoothstep(cam.dist, 12, 60)); lens.render(); }
  renderer.setAnimationLoop(() => { if (running) frame(); });
  applyCam(); renderer.compile(scene, camera);
  try { groundAt(0, 0); groundPx(); } catch (e) { console.warn('[map] ground prep', e); }   // the grass's two look-up tables, read once here (behind the loading screen) instead of in the first dive

  const P3 = new THREE.Vector3();
  return {
    cam, camera, renderer, scene, marks, el, views, sunDir: SUN_DIR,   // sunDir: mutable, the director swings it to a landmark's own sun for the dive
    frame,
    setRunning(on) { running = on; if (on) frame(); },
    setInteractive(on) { interactive = on; if (!on) { drag = null; pinch = null; pts.clear(); goal.on = false; spin?.kill(); }
      el.style.pointerEvents = on ? 'auto' : 'none'; setCur(on ? CUR : ''); compass.style.opacity = on ? 1 : 0; compass.style.pointerEvents = on ? 'auto' : 'none'; },
    onPick(fn) { onPick = fn; }, onUser(fn) { onUser = fn; },
    /** where the next flight will land ({x, z}), so the grass is grown there ahead; null: follow the camera */
    grassAim(p) { grassAim = p ? { x: p.x, z: p.z } : null; },
    /** the map's view of a landmark seen as its page sees it: page az → map az (the model is turned by its heading).
     *  With `metres` (the page's own camera distance for this view) and `base` (the page model's footprint centre and
     *  floor, metres) the view is exact: same target point, same distance, at the miniature's scale. distK 2.4 = that view. */
    viewOf(key, hero, { distK = 3, elAdd = 0, azAdd = 0, metres = 0, base = null } = {}) {
      const m = marks.get(key), exact = hero && metres && base;
      const t = exact ? m.root.localToWorld(P3.set(hero.tx - base.x, hero.ty - base.y, hero.tz - base.z)) : m.center;
      return { tx: t.x, ty: t.y, tz: t.z, az: (hero?.az ?? 180) - (m.yaw || 0) + azAdd,
        el: Math.min(80, (hero?.el ?? 30) + elAdd), dist: exact ? metres * m.scale * distK / 2.4 : Math.max(1.2, m.radius * distK), fov: 30 };
    },
  };
}
