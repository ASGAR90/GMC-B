// ─────────────────────────────────────────────────────────────────────────────
// GMC landmark page · v1.0.0
// The shared frame for the landmark pages added after O1/O2/O4 (ChoeGo, Jangchub Chorten, Old Town,
// Zhabtog, Iconic Stupa). It does what those three pages do by hand: kit stage + textures, the v02
// masterplan-map environment (dark-teal block ground fading into a teal void, scattered lights),
// a composed camera rig (orbit springs back, wheel/pinch zoom to cursor, pan), dusk/golden/day/clay
// looks, warm lamps that light up in a cascade, the UI-shell director (component mode) and the
// window.__api the shell drives (director, pause, warm, setExposure, cascade).
//
//   import { landmarkPage } from 'gmc-landmark-page';
//   await landmarkPage({ code: 'O5', name, sub, status, build(k) { … }, hero, overview, components, views, bounds });
//
// build(k) gets a geometry kit `k` (k.M materials, k.layer(name), k.put/flush merging bins, rbox/bx/cyl/lathe/
// rod helpers, k.lamp() glow materials, k.ground for the site) and returns { lamps?: [[mat, k]...] , hitList? }.
// Units: metres, north = −Z, ground at y 0.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createDirector, isEmbedded } from 'gmc-component-mode';
import { createPeople } from 'gmc-people';
import { prepareTextures, createStage, createNoise, createTrees, metricUV, scaleUV, variant, MOODS, KIT_VERSION, sunDirection, countTriangles } from 'gmc-kit';

export const LANDMARK_PAGE_VERSION = '1.0.0';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const CSS = `
  :root { color-scheme: dark; --bg: #18130f; --ink: #efece6; --ink-2: rgba(239,236,230,.7); --line: rgba(239,236,230,.14); --panel: rgba(24,19,15,.64);
    --saffron: #fe6417; --maroon: #6d0033; --honey: #ffc450;
    --f-display: "Belleza", "Cormorant Garamond", Georgia, serif; --f-body: "Alegreya Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
    --f-mono: "JetBrains Mono", ui-monospace, "Cascadia Mono", Consolas, monospace; }
  html, body { height: 100%; margin: 0; background: var(--bg); color: var(--ink); font-family: var(--f-body); overflow: hidden; }
  #stage { position: fixed; inset: 0; touch-action: none; } #stage canvas { display: block; }
  .mono { font-family: var(--f-mono); font-size: 11px; letter-spacing: .05em; }
  .panel { position: fixed; background: var(--panel); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid var(--line); border-radius: 16px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; } .chip { padding: 4px 9px; border: 1px solid var(--line); border-radius: 999px; color: var(--ink-2); white-space: nowrap; } .chip b { color: var(--ink); font-weight: 500; }
  #telemetry { top: calc(16px + env(safe-area-inset-top, 0px)); left: calc(16px + env(safe-area-inset-left, 0px)); padding: 8px; max-width: 360px; }
  #variants { top: calc(16px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); padding: 5px; display: flex; gap: 6px; }
  .seg { display: flex; border-radius: 999px; overflow: hidden; } .sep { width: 1px; background: var(--line); margin: 4px 0; }
  button { font: 500 12px var(--f-body); letter-spacing: .1em; text-transform: uppercase; color: var(--ink-2); background: transparent; border: 0; padding: 8px 14px; cursor: pointer; border-radius: 999px; }
  button:hover { color: var(--ink); background: rgba(239,236,230,.07); } button:focus-visible { outline: 2px solid var(--honey); outline-offset: 2px; }
  button[aria-pressed="true"] { color: var(--bg); background: var(--ink); }
  #hints { top: calc(16px + env(safe-area-inset-top, 0px)); right: calc(16px + env(safe-area-inset-right, 0px)); padding: 12px 16px; line-height: 1.75; color: var(--ink-2); } #hints b { color: var(--ink); font-weight: 500; }
  #dock { bottom: calc(16px + env(safe-area-inset-bottom, 0px)); left: calc(16px + env(safe-area-inset-left, 0px)); padding: 16px 18px; width: min(560px, calc(100vw - 32px)); display: grid; gap: 10px; }
  #status { color: var(--ink-2); display: flex; gap: 14px; flex-wrap: wrap; } #status .dot { color: var(--saffron); }
  #dock h1 { font: 400 clamp(22px, 3.2vw, 34px)/1.05 var(--f-display); margin: 0; letter-spacing: .01em; text-wrap: balance; } #sub { color: var(--ink-2); }
  .actions { display: flex; flex-wrap: wrap; gap: 6px; } .actions button { border: 1px solid var(--line); } .actions button.primary { background: var(--maroon); color: var(--ink); border-color: transparent; }
  .meters { display: grid; grid-template-columns: auto 1fr auto; gap: 6px 10px; align-items: center; }
  .bar { height: 4px; border-radius: 4px; background: rgba(239,236,230,.12); overflow: hidden; } .bar i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #ffaa3c, #fff3dc); border-radius: 4px; }
  #loader { position: fixed; inset: 0; display: grid; place-items: center; background: radial-gradient(circle at 50% 55%, #241d18, var(--bg) 70%); z-index: 20; transition: opacity .8s cubic-bezier(.16,1,.3,1); }
  #loader .flame { width: 14px; height: 14px; border-radius: 50%; margin: 0 auto 14px; background: radial-gradient(circle, #fff3dc, #ffc450 45%, rgba(254,120,40,0) 72%); box-shadow: 0 0 22px 6px rgba(255,170,60,.35); animation: breathe 1.6s ease-in-out infinite; }
  @keyframes breathe { 50% { transform: scale(1.25); opacity: .75; } }
  #err { position: fixed; right: 16px; bottom: 16px; max-width: 60vw; color: #ff8a8d; }
  @media (max-width: 820px) { #hints { display: none; } #telemetry { max-width: calc(100vw - 32px); } #variants { top: auto; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); left: auto; right: calc(16px + env(safe-area-inset-right, 0px)); transform: none; flex-direction: column; } #dock { bottom: calc(110px + env(safe-area-inset-bottom, 0px)); } }
  @media (prefers-reduced-motion: reduce) { #loader .flame { animation: none; } }`;

function chrome({ name, code, sub, status, views }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const vb = Object.keys(views).map((v, i) => `<button data-view="${v}" aria-pressed="${i === 0}">${views[v].label ?? v}</button>`).join('');
  document.body.insertAdjacentHTML('beforeend', `
<div id="stage" aria-label="${name}, 3D model"></div>
<div id="telemetry" class="panel"><div class="chips mono">
  <span class="chip">FPS::<b id="t-fps">–</b></span><span class="chip">MOOD::<b id="t-mood">DUSK</b></span>
  <span class="chip">LAMPS::<b id="t-lit">OFF</b></span><span class="chip">ZOOM::<b id="t-zoom">1.00</b></span><span class="chip">QUALITY::<b id="t-q">HIGH</b></span>
</div></div>
<div id="variants" class="panel">
  <div class="seg" role="group" aria-label="Look">
    <button data-look="dusk" aria-pressed="true">Dusk</button><button data-look="golden" aria-pressed="false">Golden</button>
    <button data-look="day" aria-pressed="false">Day</button><button data-look="clay" aria-pressed="false">Clay</button>
  </div><span class="sep"></span><div class="seg" role="group" aria-label="View">${vb}</div>
</div>
<div id="hints" class="panel mono">
  <b>Wheel / pinch</b> zoom to cursor · <b>+ −</b><br><b>Drag</b> orbit (springs back) · <b>Shift / right-drag</b> pan<br>
  <b>L</b> lamps · <b>1 2 3 4</b> dusk / golden / day / clay · <b>V</b> view<br><b>0</b> or <b>double-click</b> reset · <b>Q</b> quality
</div>
<div id="dock" class="panel">
  <div id="status" class="mono"><span><span class="dot">●</span> ${status}::<b id="s-state">WARMING</b></span><span>GMC::${code}</span><span>KIT::<b id="s-kit">–</b></span></div>
  <h1>${name}</h1><div id="sub" class="mono">${sub}</div>
  <div class="actions"><button id="a-lights" class="primary">Lamps off</button><button id="a-reset">Reset view</button><button id="a-q">Quality: high</button><button id="a-glb" hidden>Export GLB</button></div>
  <div class="meters mono"><span>GLOW</span><span class="bar"><i id="m-glow"></i></span><span id="m-glow-v">0%</span></div>
</div>
<div id="err" class="mono" hidden></div>
<div id="loader"><div class="mono" style="text-align:center;color:rgba(239,236,230,.72)"><div class="flame"></div>BUILDING::TEXTURES</div></div>`);
}

/** geometry kit handed to a page's build() */
function makeKit(stage, root, seed) {
  const M = stage.materials;
  const ni = g => g.index ? g.toNonIndexed() : g;
  const bins = new Map();
  const UP = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rnd = (() => { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
  const lamps = [];
  const k = {
    THREE, M, V, rnd, variant, createTrees, createPeople, metricUV, scaleUV, mergeGeometries, smooth, clamp,
    layer(name, parent = root) { const g = new THREE.Group(); g.name = name; parent.add(g); return g; },
    put(key, g) { if (!bins.has(key)) bins.set(key, []); bins.get(key).push(ni(g)); return g; },
    flush(key, mat, parent, name, { cast = true } = {}) {
      const list = bins.get(key); if (!list?.length) return null;
      // normalise attribute sets (shape/extrude geometries carry the same three, rounded boxes too)
      const m = new THREE.Mesh(mergeGeometries(list.map(g => { for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }), false), mat);
      m.name = name; m.castShadow = cast; m.receiveShadow = true; parent.add(m); bins.delete(key); return m;
    },
    rbox: (w, h, d, r = .06, seg = 2, along = null) => metricUV(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)), { along }),
    bx: (w, h, d, along = null) => metricUV(new THREE.BoxGeometry(w, h, d), { along }),
    at(g, x, y, z, ry = 0, rz = 0, rx = 0) { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); },
    cyl: (r0, r1, h, seg = 24, open = false) => scaleUV(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), 2 * Math.PI * Math.max(r0, r1, .01), h),
    /** lathe from [[r, y], …] (bottom → top), UVs in metres */
    lathe(pts, seg = 48) { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-3), y)), seg); const rm = Math.max(...pts.map(p => p[0])); return scaleUV(g, 2 * Math.PI * rm, Math.max(...pts.map(p => p[1])) - Math.min(...pts.map(p => p[1]))); },
    rod(a, b, r0, r1 = r0, seg = 8) {
      const len = a.distanceTo(b), g = scaleUV(new THREE.CylinderGeometry(r1, r0, len, seg), 2 * Math.PI * r0, len);
      const q = new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize());
      return ni(g).applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)));
    },
    /** hipped roof over a w × d rectangle (eaves `over` out), base at y 0: a shape grown back out by three's bevel */
    hipRoof(w, d, over = 1, rise = 2.4, ridge = .6) {
      const W = w + 2 * over, Dd = d + 2 * over, inset = Math.max(.01, Math.min(W, Dd) / 2 - ridge / 2), iw = W - 2 * inset, id = Dd - 2 * inset;
      const s = new THREE.Shape(); s.moveTo(-iw / 2, -id / 2); s.lineTo(iw / 2, -id / 2); s.lineTo(iw / 2, id / 2); s.lineTo(-iw / 2, id / 2); s.lineTo(-iw / 2, -id / 2);
      const g = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelThickness: rise, bevelSize: inset, bevelSegments: 1 }).rotateX(-Math.PI / 2);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);
      g.computeVertexNormals(); return metricUV(g);
    },
    /** instanced boxes/geometry: items [{x,y,z,ry,sx,sy,sz}] */
    instanced(geo, mat, items, parent, name) {
      const inst = new THREE.InstancedMesh(geo, mat, items.length), d = new THREE.Object3D(); inst.name = name;
      items.forEach((t, i) => { d.position.set(t.x, t.y, t.z); d.rotation.set(t.rx ?? 0, t.ry ?? 0, t.rz ?? 0); d.scale.set(t.sx ?? 1, t.sy ?? 1, t.sz ?? 1); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
      inst.castShadow = true; inst.receiveShadow = true; parent.add(inst); return inst;
    },
    /** a warm glow material that the lamp cascade drives (order: 0 → first to light) */
    lamp(order = 0, gain = 1) { const m = variant(M.M_window_glow, {}); lamps.push({ mat: m, order, gain, level: 0, vel: 0, target: 0 }); return m; },
    /** timber/plaster material that warms with the lamps (emissive follows the cascade) */
    warm(base, color = 0xffb062, order = 0, gain = 1) { const m = variant(base, { emissive: new THREE.Color(color), emissiveIntensity: 0 }); lamps.push({ mat: m, order, gain, level: 0, vel: 0, target: 0, emissive: true }); return m; },
    lamps,
  };
  return k;
}

/**
 * cfg: { code, name, sub, status, seed, views: { aerial: { az, el, target:[x,y,z], half, label } … }, bounds: [[x0,y0,z0],[x1,y1,z1]],
 *        site: { X0, X1, Z0, Z1, heightAt?(x,z) }, build(k, ctx), hero, overview, components }
 */
export async function landmarkPage(cfg) {
  const $ = id => document.getElementById(id);
  chrome(cfg);
  const EMBED = isEmbedded();
  try {
    await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), new Promise(r => setTimeout(r, 120))]);
    await prepareTextures({ quality: 'high' });
    const stage = createStage({ container: $('stage'), mood: 'dusk' });
    stage.controls.dispose(); stage.renderer.setAnimationLoop(null);   /* the kit's review loop is not needed while the page builds: the page starts its own */
    const M = stage.materials, camera = stage.camera, renderer = stage.renderer;
    const T0 = performance.now(), lap = n => console.info(`[${cfg.code}] ${n}: +${(performance.now() - T0).toFixed(0)} ms`);

    const root = new THREE.Group(); root.name = cfg.rootName ?? ('gmc_obj_' + cfg.code.toLowerCase());
    const context = new THREE.Group(); context.name = '__context';
    const k = makeKit(stage, root, cfg.seed ?? 5101);

    // ── site ground (the plinth the map environment continues from)
    const S = { X0: -90, X1: 90, Z0: -70, Z1: 70, ...(cfg.site ?? {}) };
    const { fbm } = createNoise(cfg.seed ?? 5101);
    const heightAt = S.heightAt ?? ((x, z) => fbm(x / 70, z / 70, 3) * .08 - .1);
    k.ground = heightAt; k.context = context;
    { const nx = Math.round((S.X1 - S.X0) / 1.5), nz = Math.round((S.Z1 - S.Z0) / 1.5), pos = [], uv = [], idx = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = S.X0 + (S.X1 - S.X0) * i / nx, z = S.Z0 + (S.Z1 - S.Z0) * j / nz; pos.push(x, heightAt(x, z), z); uv.push(x, -z); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, M.M_terrain); m.name = 'site_ground'; context.add(m); }

    const built = (await cfg.build(k, { root, context, stage, heightAt })) ?? {};
    lap('model built');

    // ── v02 masterplan-map environment (as O1 v03 / O4 v02)
    const MAP_BG = new THREE.Color(0x0f2a2d);
    { const sm = smooth, U = { uBg: { value: MAP_BG } };
      const VERT_HEAD = ['#include <common>', 'varying vec3 vPW; varying float vMist;', '#ifdef MAP_MIST', 'attribute float mist;', '#endif'].join('\n');
      const VERT_POS = ['#include <worldpos_vertex>', 'vec4 mpw = vec4(transformed, 1.);', '#ifdef USE_INSTANCING', 'mpw = instanceMatrix * mpw;', '#endif',
        'vPW = (modelMatrix * mpw).xyz;', '#ifdef MAP_MIST', 'vMist = mist;', '#else', 'vMist = 0.;', '#endif'].join('\n');
      const FRAG_HEAD = ['#include <common>', 'uniform vec3 uBg; varying vec3 vPW; varying float vMist;', 'float mH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }'].join('\n');
      const FRAG_COL = ['#include <color_fragment>',
        '{ vec2 bq = vPW.xz / vec2(11., 7.); bq.x += step(1., mod(floor(bq.y), 2.)) * .5;',
        '  vec2 bc = floor(bq), bf = fract(bq); float lit = .84 + .3 * mH(bc + 13.7);',
        '  lit *= mix(1., .82, clamp(step(bf.x, .07) + step(bf.y, .09), 0., 1.)) * mix(1., 1.08, step(.92, bf.y));',
        '  lit *= .88 + .24 * mH(floor(vPW.xz / vec2(37., 23.) + 3.3)); diffuseColor.rgb *= lit; }'].join('\n');
      const FRAG_END = ['gl_FragColor.rgb = mix(gl_FragColor.rgb, uBg, clamp(vMist, 0., 1.));', '#include <dithering_fragment>'].join('\n');
      const groundMat = (hex, mist = false) => {
        const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).multiplyScalar(.38), roughness: .95, metalness: 0 });
        m.name = 'M_map_ground'; m.userData.clay = m; if (mist) m.defines = { MAP_MIST: 1 };
        m.customProgramCacheKey = () => 'mapground' + mist;
        m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U);
          sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <worldpos_vertex>', VERT_POS);
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_HEAD).replace('#include <color_fragment>', FRAG_COL).replace('#include <dithering_fragment>', FRAG_END); };
        return m; };
      context.getObjectByName('site_ground').material = groundMat(0x2a7f8f);
      const { X0, X1, Z0, Z1 } = S, E = 320, ST = 4, hx = (X1 - X0) / 2, hz = (Z1 - Z0) / 2, half = Math.max(hx, hz);
      const BX0 = X0 - E, BX1 = X1 + E, BZ0 = Z0 - E, BZ1 = Z1 + E, nx = Math.round((BX1 - BX0) / ST), nz = Math.round((BZ1 - BZ0) / ST);
      const pos = new Float32Array((nx + 1) * (nz + 1) * 3), mist = new Float32Array((nx + 1) * (nz + 1)), idx = [];
      for (let j = 0, q = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, q++) {
        const x = BX0 + i * ST, z = BZ0 + j * ST, cx = clamp(x, X0, X1), cz = clamp(z, Z0, Z1), d = Math.hypot(x - cx, z - cz);
        let y;
        if (d === 0) y = heightAt(x, z) - 1.5;
        else { y = heightAt(cx, cz) * (1 - sm(0, half * .9, d)) + .25 * (Math.sin(x * .013 + z * .007) * Math.sin(z * .011 - x * .004));
          mist[q] = Math.max(sm(half * .25, half * 2.2, d), 1 - sm(0, E * .25, Math.min(x - BX0, BX1 - x, z - BZ0, BZ1 - z))); }
        pos.set([x, y, z], q * 3);
      }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, dd = c + 1; idx.push(a, c, b, b, c, dd); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('mist', new THREE.BufferAttribute(mist, 1)); g.setIndex(idx); g.computeVertexNormals();
      const sur = new THREE.Mesh(g, groundMat(0x2a7f8f, true)); sur.name = 'map_surround'; sur.castShadow = false; sur.receiveShadow = true; context.add(sur);
      const N = 170, lp = new Float32Array(N * 3), lc = new Float32Array(N * 3), warmC = new THREE.Color(0xffc45a), cool = new THREE.Color(0xbff3ea), c = new THREE.Color();
      for (let q = 0, t = 0; q < N && t < 60000; t++) {
        const i = Math.floor(k.rnd() * (pos.length / 3)), x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
        if (mist[i] > .7 || (x > X0 - 10 && x < X1 + 10 && z > Z0 - 10 && z < Z1 + 10)) continue;
        lp.set([x, y + 1, z], q * 3); c.copy(k.rnd() < .85 ? warmC : cool).multiplyScalar(2.2 + k.rnd() * 2.6); lc.set([c.r, c.g, c.b], q * 3); q++;
      }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
      const pts = new THREE.Points(lg, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false }));
      pts.name = 'ground_lights'; context.add(pts);
    }
    stage.content.add(context);
    stage.add(root);
    root.traverse(o => { if (o.isMesh && [].concat(o.material)[0].name === 'M_glass') o.castShadow = false; });
    context.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
    { const [a, b] = cfg.bounds; stage.rig.fit(new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 4096); }
    await renderer.compileAsync(stage.scene, camera);
    lap('shaders compiled');

    // ── UI state
    let look = 'dusk', quality = 'high';
    const press = (sel, val, attr) => document.querySelectorAll(sel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset[attr] === val)));
    function setLook(v) { look = v; stage.setMood(v === 'clay' ? 'day' : v); stage.setClay(v === 'clay'); stage.scene.background = MAP_BG; press('[data-look]', v, 'look'); $('t-mood').textContent = v.toUpperCase(); }
    document.querySelectorAll('[data-look]').forEach(b => b.onclick = () => setLook(b.dataset.look));
    const L = k.lamps, orders = [...new Set(L.map(l => l.order))].sort((a, b) => a - b);
    function cascade(on) { const seq = on ? orders : [...orders].reverse(); seq.forEach((o, i) => setTimeout(() => L.filter(l => l.order === o).forEach(l => { l.target = on ? 1 : 0; }), i * 220)); setTimeout(syncLightsButton, seq.length * 220 + 20); }
    const anyOn = () => L.some(l => l.target > 0);
    function syncLightsButton() { $('a-lights').textContent = anyOn() ? 'Lamps off' : 'Lamps on'; }
    $('a-lights').onclick = () => cascade(!anyOn());
    function setQuality(q) { quality = q; stage.setQuality(q); $('t-q').textContent = q.toUpperCase(); $('a-q').textContent = 'Quality: ' + q; }
    $('a-q').onclick = () => setQuality(quality === 'high' ? 'low' : 'high');
    if (['localhost', '127.0.0.1'].includes(location.hostname)) { $('a-glb').hidden = false; $('a-glb').onclick = () => stage.exportGLB(root); }
    $('s-kit').textContent = KIT_VERSION;

    // ── camera rig
    const VIEWS = Object.fromEntries(Object.entries(cfg.views).map(([n, v]) => [n, { ...v, target: new THREE.Vector3(...v.target) }]));
    let view = Object.keys(VIEWS)[0];
    const cur = { az: VIEWS[view].az, el: VIEWS[view].el, target: VIEWS[view].target.clone(), half: VIEWS[view].half };
    const st = { yaw: 0, pitch: 0, yawT: 0, pitchT: 0, zoom: 1, zoomT: 1, pan: new THREE.Vector3(), panT: new THREE.Vector3() };
    const distFor = half => { const aspect = innerWidth / innerHeight, vf = camera.fov * Math.PI / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * aspect);
      return Math.max((aspect < 1 ? half * .62 : half) / Math.tan(hf / 2), half * .5 / Math.tan(vf / 2)); };
    function setView(v) { view = v; press('[data-view]', v, 'view'); st.panT.set(0, 0, 0); st.zoomT = 1; st.yawT = st.pitchT = 0; }
    document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => setView(b.dataset.view));
    const ray = new THREE.Raycaster(), hit = new THREE.Vector3(), plane = new THREE.Plane(), fwd = new THREE.Vector3();
    const ndc = (cx, cy) => new THREE.Vector2(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
    const PAN = cfg.panLimit ?? 90;
    function clampPan() { st.panT.x = clamp(st.panT.x, -PAN, PAN); st.panT.y = clamp(st.panT.y, -8, PAN * .4); st.panT.z = clamp(st.panT.z, -PAN, PAN); }
    function zoomAt(cx, cy, f) {
      const nz = clamp(st.zoomT * f, .06, 1.6), c = cur.target.clone().add(st.panT);
      camera.getWorldDirection(fwd); plane.setFromNormalAndCoplanarPoint(fwd.clone().negate(), c); ray.setFromCamera(ndc(cx, cy), camera);
      if (ray.ray.intersectPlane(plane, hit)) { const q = 1 - nz / st.zoomT; st.panT.addScaledVector(hit.sub(c), q); }
      st.zoomT = nz; if (st.zoomT >= .999) st.panT.set(0, 0, 0); clampPan();
    }
    function reset() { st.yawT = st.pitchT = 0; st.zoomT = 1; st.panT.set(0, 0, 0); }
    $('a-reset').onclick = reset;
    const el = renderer.domElement, pointers = new Map(); let drag = null, pinch0 = null;
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), z: st.zoomT }; drag = null; return; }
      drag = { mode: e.shiftKey || e.button === 2 ? 'pan' : 'orbit', x: e.clientX, y: e.clientY }; el.style.cursor = drag.mode === 'pan' ? 'move' : 'grabbing';
    });
    el.addEventListener('pointermove', e => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch0 && pointers.size === 2) { const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, (pinch0.z * pinch0.d / d) / st.zoomT); return; }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      if (drag.mode === 'orbit') { st.yawT = clamp(st.yawT - dx * .18, -70, 70); st.pitchT = clamp(st.pitchT + dy * .1, -cur.el + 1.5, 55 - cur.el); }
      else { const q = distFor(cur.half) * st.zoom * Math.tan(camera.fov * Math.PI / 360) * 2 / innerHeight;
        const rx = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), uy = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
        st.panT.addScaledVector(rx, -dx * q).addScaledVector(uy, dy * q); clampPan(); }
    });
    const end = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch0 = null; drag = null; el.style.cursor = 'grab'; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(e.deltaY * .0012)); }, { passive: false });
    el.addEventListener('dblclick', reset);
    addEventListener('keydown', e => {
      if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
      const q = e.key.toLowerCase(), names = Object.keys(VIEWS);
      if (q === 'l') $('a-lights').click();
      else if (q === '1') setLook('dusk'); else if (q === '2') setLook('golden'); else if (q === '3') setLook('day'); else if (q === '4') setLook('clay');
      else if (q === 'v') setView(names[(names.indexOf(view) + 1) % names.length]);
      else if (q === '0') reset(); else if (q === 'q') $('a-q').click();
      else if (q === '+' || q === '=') zoomAt(innerWidth / 2, innerHeight / 2, .8); else if (q === '-') zoomAt(innerWidth / 2, innerHeight / 2, 1.25);
    });
    el.style.cursor = 'grab';

    // ── loop
    const clock = new THREE.Clock(); let frames = 0, acc = 0, t0 = performance.now(), downgraded = false, uiTick = 1, fixedDt = 0;
    const director = createDirector(stage, { hero: cfg.hero, overview: cfg.overview, components: cfg.components });
    const loop = () => {
      const dt = fixedDt || Math.min(clock.getDelta(), .05), kk = 1 - Math.exp(-dt * 7), kv = 1 - Math.exp(-dt * 3.2);
      const V_ = VIEWS[view]; cur.az += (V_.az - cur.az) * kv; cur.el += (V_.el - cur.el) * kv; cur.half += (V_.half - cur.half) * kv; cur.target.lerp(V_.target, kv);
      if (!drag) { st.yawT *= Math.exp(-dt * 1.6); st.pitchT *= Math.exp(-dt * 1.6); }
      st.yaw += (st.yawT - st.yaw) * kk; st.pitch += (st.pitchT - st.pitch) * kk; st.zoom += (st.zoomT - st.zoom) * kk; st.pan.lerp(st.panT, kk);
      const tgt = cur.target.clone().add(st.pan), dist = distFor(cur.half) * st.zoom;
      camera.position.copy(tgt).addScaledVector(sunDirection(cur.az + st.yaw, clamp(cur.el + st.pitch, 1.5, 80)), dist); camera.lookAt(tgt);
      camera.near = Math.max(.2, dist / 1500); camera.far = 6000; camera.updateProjectionMatrix();
      director.drive(camera);
      const mood = MOODS[look === 'clay' ? 'day' : look], dusk = look === 'dusk' || look === 'golden', gk = look === 'golden' ? .5 : 1;
      let sum = 0;
      for (const l of L) {
        l.vel += (l.target - l.level) * 70 * dt; l.vel *= Math.exp(-dt * 11); l.level = Math.max(0, l.level + l.vel * dt);
        if (l.emissive) l.mat.emissiveIntensity = (dusk ? gk * 1.2 : .08) * l.level * l.gain;
        else l.mat.color.set(mood.glow.color).multiplyScalar(mood.glow.scale * (dusk ? l.level * l.gain : 1));
        sum += Math.min(l.level, 1);
      }
      built.tick?.(dt, { look, dusk });
      if ((uiTick += dt) > .1) { uiTick = 0; const avg = L.length ? sum / L.length : 0;
        $('m-glow').style.width = (avg * 100).toFixed(0) + '%'; $('m-glow-v').textContent = (avg * 100).toFixed(0) + '%';
        $('t-lit').textContent = anyOn() ? 'ON' : 'OFF'; $('t-zoom').textContent = (1 / st.zoom).toFixed(2) + '×';
        $('s-state').textContent = anyOn() ? 'LIVE' : 'DARK'; }
      stage.composer.render();
      if (fixedDt) return;
      frames++; acc += dt; if (acc > .5) { $('t-fps').textContent = Math.round(frames / acc); if (!downgraded && performance.now() - t0 > 3500 && frames / acc < 34 && quality === 'high') { downgraded = true; setQuality('low'); } frames = 0; acc = 0; }
    };
    renderer.setAnimationLoop(loop);
    setLook(EMBED ? 'golden' : 'dusk');
    setTimeout(() => { $('loader').style.opacity = 0; setTimeout(() => $('loader')?.remove(), 900); if (!EMBED) setTimeout(() => cascade(true), 700); }, 60);
    const report = (() => { try { return stage.validate(root); } catch (e) { return { ok: false, errors: [String(e)] }; } })(); console.info(`[${cfg.code}] validate`, report);
    window.__api = { stage, root, context, st, cur, setLook, setView, reset, zoomAt, cascade, validate: () => stage.validate(root), tris: () => countTriangles(root),
      lightsNow(v = 1) { L.forEach(l => { l.target = v; l.level = v; l.vel = 0; }); syncLightsButton(); },
      step(n = 30) { fixedDt = 1 / 30; for (let i = 0; i < n; i++) loop(); fixedDt = 0; },
      director, embedded: EMBED,
      pause(v) { renderer.setAnimationLoop(v ? null : loop); if (!v) { clock.getDelta(); frames = 0; acc = 0; t0 = performance.now(); } },   // each wake starts the speed check afresh: hidden or cross-fade frames must not drop the quality
      warm() { loop(); clock.getDelta(); },
      setExposure(q) { renderer.toneMappingExposure = MOODS[look === 'clay' ? 'day' : look].exposure * q; } };
    window.__ok = true;
  } catch (e) {
    console.error(e); window.__err = String(e && e.stack || e);
    const er = $('err'); if (er) { er.hidden = false; er.textContent = 'Could not build the model: ' + e.message; }
    $('loader')?.remove();
  }
}
