// ─────────────────────────────────────────────────────────────────────────────
// GMC Landmarks · UI director (GSAP)
// The journey starts on the Bhutan miniature (ui/bhutan-map.js): real terrain, today's Gelephu as
// block clusters and the 8 landmark miniatures. Click a landmark model (or a dot) and a drone flight
// carries the camera across the map and dives onto it; the landmark's own model (its page in an
// iframe, ?embed=1) resolves underneath at the same angle. Leaving a landmark rises back out over
// the map. No cloud transitions. (EMBED, inside the old Gelephu story, keeps the story's own veil.)
// ─────────────────────────────────────────────────────────────────────────────
import { createCornerMap } from './corner-map.js';
import { createBhutanMap } from './bhutan-map.js?v=x26';
import { createRegionZoom } from './region-zoom.js?v=3';

const gsap = window.gsap; gsap.registerPlugin(window.Observer, window.CustomEase);
window.CustomEase.create('settle', '.16,1,.3,1'); window.CustomEase.create('cinema', '.76,0,.24,1'); window.CustomEase.create('pass', '.3,.54,.7,.64'); window.CustomEase.create('land', '.25,.55,.3,1');   // 'land': the dive's settle with a gentler first moment (slope 2.2, not 6.25), so a flight can run into it without a surge
const LAND0 = .55 / .25;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const params = new URLSearchParams(location.search), INTRO = 1, EMBED = params.get('embed') === 'gmc';   // EMBED: inside the Gelephu story, started by its click
//   // this bundle is locked to idea 1   // two ideas: 1 (cloud sea) and 3 (the video's glide)
const wait = s => new Promise(r => gsap.delayedCall(s, r));
const fail = e => { console.error(e); const er = $('#err'); er.hidden = false; er.textContent = 'UI error: ' + (e.message || e); };

// ── chapters (8 dots, all built; user's order: healthcare → temple-dam → airport, then the five added landmarks) ─────────────
const M = 'models/objects/';   // iframe URLs resolve against the page, which sits at the bundle root
const CHAPTERS = [
  { id: 'health', kind: 'Gelephu Mindfulness City', name: 'HEALTHCARE', dot: 'Healthcare<br>Centre', url: M + 'gmc_obj_o4-healthcare-centre_v02.html', live: true, pin: { zone: 'health' } },
  { id: 'dam', kind: 'Temple-Dam', name: 'SANKOSH', dot: 'Sankosh<br>Temple-Dam', url: M + 'gmc_obj_o2-temple-dam_v02.html', live: true, pin: { zone: 'dam' } },
  { id: 'airport', kind: 'International Airport', name: 'GELEPHU', dot: 'International<br>Airport', url: M + 'gmc_obj_o1-airport_v03.html', live: true, pin: { zone: 'airport' } },
  // the five landmarks added after the first three (built on shared/gmc-landmark-page.js; sites provisional)
  { id: 'choego', kind: 'Mixed-use Block', name: 'CHOEGO GMC', dot: 'ChoeGo<br>GMC', url: M + 'gmc_obj_o5-choego-gmc_v01.html', live: true, pin: { zone: 'choego' } },
  { id: 'oldtown', kind: 'Gelephu Town', name: 'OLD TOWN', dot: 'Old<br>Town', url: M + 'gmc_obj_o6-old-town_v01.html', live: true, pin: { zone: 'oldtown' } },
  { id: 'chorten', kind: '108 Stupas', name: 'JANGCHUB CHORTEN', dot: 'Jangchub<br>Chorten', url: M + 'gmc_obj_o7-jangchub-chorten_v01.html', live: true, pin: { zone: 'chorten' } },
  { id: 'stupa', kind: 'Landmark', name: 'ICONIC STUPA', dot: 'Iconic<br>Stupa', url: M + 'gmc_obj_o9-iconic-stupa_v01.html', live: true, pin: { zone: 'stupa' } },
  { id: 'zhabtog', kind: 'Community Forest', name: 'ZHABTOG', dot: 'Zhabtog', url: M + 'gmc_obj_o8-zhabtog_v01.html', live: true, pin: { zone: 'zhabtog' } },
];
const LIVE = CHAPTERS.filter(c => c.live);

// ── state ────────────────────────────────────────────────────────────────────
let corner = null, state = 'loading', cur = null, catIdx = -1, busy = false, drift = null, handles = [], atlas = null, fl = null;

// ── model frames (current + one preloaded) ───────────────────────────────────
const frames = new Map();
function loadFrame(ch) {
  if (frames.has(ch.id)) return frames.get(ch.id).ready;
  const el = document.createElement('iframe'); el.title = ch.kind; el.src = ch.url + '?embed=1&v=f2'; el.setAttribute('allow', 'autoplay');
  $('#frames').appendChild(el);
  const rec = { el, api: null, ch };
  rec.ready = new Promise((res, rej) => {
    let waited = 0;   // counts only time the page could really work (not a hidden tab or a sleeping laptop)
    const poll = () => { if (!el.isConnected) return;   // the page was dropped while building: nothing to report
      try { const w = el.contentWindow; if (w && w.__ok) { rec.api = w.__api; prepare(ch, rec.api); return res(rec); } if (w && w.__err) return rej(new Error(ch.id + ': ' + w.__err)); } catch (e) { /* not ready */ }
      if ((waited += document.hidden ? 0 : 150) > 120000) return rej(new Error('timeout loading ' + ch.id)); setTimeout(poll, 150); };
    el.addEventListener('load', poll, { once: true });
  });
  frames.set(ch.id, rec); return rec.ready;
}
// ambience (user's choice, 350 %): 3.5 × the component-mode umber, √3.5 × the scene's fill light, in every landmark,
// for the whole journey (arrival views and the component / detail views)
const AMB = 3.5;
const applyAmbience = api => api?.director?.setAmbient?.(AMB);
// the cover (title) is golden hour on a warm sand ground; Explore goes back to the night masterplan ground
const COVER_GROUND = 0xc4a682, COVER_ROCK = 0x9c8466, COVER_MIST = 0xf0d4a6, COVER_EXP = 1.25;
function coverLight(a, on) {
  const s = a?.stage?.scene; if (!s || a._cover === on) return;
  if (!a._night) { const g = [], exp = a.setExposure;   // the teal map ground of every page (site, surround, gorge, valley, embankment, boulders)
    s.traverse(o => { const m = o.isMesh && [].concat(o.material)[0]; if (m && /^M_(map_ground|plaster_backdrop)$/.test(m.name) && /ground|surround|terrain|embankment|boulder/.test(o.name) && !g.some(x => x.m === m))
      g.push({ m, col: m.color.getHex(), to: /boulder/.test(o.name) ? COVER_ROCK : COVER_GROUND }); });
    a._night = { g, bg: s.background?.isColor ? s.background.getHex() : null, pts: s.getObjectByName('ground_lights') };
    a.setExposure = q => exp(q * (a._cover ? COVER_EXP : 1)); }
  const n = a._night; a._cover = on;
  n.g.forEach(x => x.m.color.set(on ? x.to : x.col));
  if (n.bg !== null) s.background.set(on ? COVER_MIST : n.bg);   // the same colour object feeds the ground's distance mist
  if (n.pts) n.pts.visible = !on;
  a.coverLook?.(on);   // the airport also swaps its own look (golden cover, dusk inside)
  a.setExposure(a._k ?? 1);
}
/** per-landmark zoom-out of every framing (arrival, overview and each component view): 1.15 = 15% further out */
const ZOOM_OUT = { health: 1.15 };
function prepare(ch, api) {
  const d = api.director, z = ZOOM_OUT[ch.id];
  if (z) [d.hero, d.overview, ...(d.components || []).map(c => c.view)].forEach(v => { if (v?.half) v.half *= z; });
  d.director(true); d.setCamera({ ...d.hero }); applyAmbience(api); coverLight(api, true);
  if (ch.id === 'airport') for (let i = 0; i < api.gables; i++) api.setGableLevel(i, 0);   // dark until the gradual light-up
}
function showFrame(id) { for (const [k, r] of frames) { const on = k === id; r.el.classList.toggle('on', on); r.api?.pause(!on); } }
function trimFrames(keep) { if (KEEP_ALL) return; for (const k of [...frames.keys()]) if (!keep.includes(k)) { frames.get(k).el.remove(); frames.delete(k); } }
const api = () => frames.get(cur?.id)?.api;
const nextLive = ch => LIVE[(LIVE.indexOf(ch) + 1) % LIVE.length];
/** smoothness: the next landmark builds only once the page is idle (never on top of a transition), then renders
 *  one hidden frame so its textures are on the GPU before its reveal, then sleeps */
function preloadNext(ch) {
  const idle = window.requestIdleCallback || (f => setTimeout(f, 200));
  setTimeout(() => idle(() => loadFrame(nextLive(ch)).then(r => { if (r.ch !== cur) { r.api.warm?.(); r.api.pause(true); } }).catch(fail), { timeout: 2500 }), 1200);
}
/** butter-smooth journeys (experiment_1, 2026-12-13): on a desktop-class machine every landmark's page is built ahead, one at a time, in quiet
 *  moments (no transition running, the visitor's hand off the map for a moment), rendered once hidden and put to sleep. A flight then never has
 *  a page building underneath it, and never has to wait over a landmark. Phones and low-memory machines keep the old two-page limit. */
const KEEP_ALL = !EMBED && !matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) >= 700 && (navigator.deviceMemory ?? 8) >= 4;   // judged by the device (a mouse, a real screen), not by how wide the window happened to be at load
let lastUser = 0, warming = false;
async function warmAll() {
  if (!KEEP_ALL || warming) return; warming = true;
  const quiet = () => new Promise(res => { const t = () => (!busy && (state === 'atlas' || state === 'hero') && performance.now() - lastUser > 1400 && !document.hidden) ? res() : setTimeout(t, 300); t(); });
  try { for (const ch of LIVE) { if (frames.get(ch.id)?.api) continue;
      await quiet(); const r = await loadFrame(ch); if (r.ch !== cur) r.api.pause(true); await quiet();   // asleep the moment it is built: no hidden rendering under a flight
      if (r.ch !== cur) { r.api.warm?.(); r.api.pause(true); }
      await new Promise(res => setTimeout(res, 700)); } }
  catch (e) { console.warn('warmAll', e); } finally { warming = false; }
}
/** smoothness: a landmark that is fully covered (opaque sky or full-screen map) stops rendering */
const sleepFrame = ch => { if (ch) frames.get(ch.id)?.api?.pause(true); };

// ── title (reference image) ──────────────────────────────────────────────────
function setTitle(ch) {
  $('#title .kind').textContent = ch.kind.toUpperCase();
  $('#title .name').innerHTML = [...ch.name].map(c => `<span class="ch">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  fitName();
}
// long names (JANGCHUB CHORTEN) are wider than the screen: shrink the type until the name fits, so it stays centred
function fitName() { const n = $('#title .name'); n.style.fontSize = ''; const w = [...n.children].reduce((t, c) => t + c.offsetWidth, 0) * 1.06, max = innerWidth * .92;
  if (w > max) n.style.fontSize = parseFloat(getComputedStyle(n).fontSize) * max / w + 'px'; }
addEventListener('resize', fitName);
function titleIn(ch) {
  setTitle(ch); const tl = gsap.timeline();
  tl.to('#title .scrim', { opacity: 1, duration: 1.4, ease: 'power1.out' }, 0).fromTo('#title .kind', { y: 18, opacity: 0, letterSpacing: '.3em' }, { y: 0, opacity: 1, letterSpacing: '.14em', duration: 1.6, ease: 'settle' }, 0)
    .fromTo('#title .ch', { yPercent: 70, opacity: 0, filter: 'blur(8px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 1.4, stagger: .06, ease: 'settle' }, '-=1.25')
    .fromTo('#explore', { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .9, ease: 'settle' }, '-=.7');
  return tl;
}
function titleOut() { return gsap.timeline().to('#title .ch', { yPercent: -60, opacity: 0, duration: .6, stagger: .025, ease: 'power2.in' })
  .to('#title .scrim', { opacity: 0, duration: .7, ease: 'power1.in' }, 0).to('#title .kind', { opacity: 0, y: -14, duration: .5, ease: 'power2.in' }, 0).to('#explore', { autoAlpha: 0, y: -14, duration: .5, ease: 'power2.in' }, 0); }

// ── chapter dots + mini-map ──────────────────────────────────────────────────
function buildDots() {
  $('#dots').innerHTML = CHAPTERS.map((c, i) => `<button type="button" data-i="${i}" class="${c.live ? '' : 'soon'}" aria-label="${c.kind}"><span class="ring"></span><span class="lab">${c.dot}</span></button>`).join('');
  $$('#dots button').forEach(b => b.onclick = () => go(CHAPTERS[+b.dataset.i]));
}
function setDot(ch) { $$('#dots button').forEach(b => b.classList.toggle('on', !!ch && CHAPTERS[+b.dataset.i] === ch)); if (ch) corner?.select(ch.id); }
function mapCorner() { const w = Math.min(470, Math.max(260, innerWidth * .31)), h = w * 280 / 623,   /* the static map's aspect */ g = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gutter')) || 32;
  return { left: innerWidth - w - g * .6, top: innerHeight - h - g * .5, width: w, height: h }; }
function placeMap(big) { gsap.set('#map', big ? { left: 0, top: 0, width: innerWidth, height: innerHeight, borderRadius: 0 } : { ...mapCorner(), borderRadius: 18 }); }
function toast(msg) { gsap.timeline().set('#toast', { textContent: msg }).to('#toast', { opacity: 1, y: -6, duration: .4 }).to('#toast', { opacity: 0, y: 0, duration: .5 }, '+=1.8'); }

// ── chapter reveal (camera descends onto the hero view; airport lights gable by gable) ──
function arrive(ch, { from = 'above' } = {}) {
  const a = frames.get(ch.id).api, d = a.director, h = d.hero;
  d.setCamera(from === 'above' ? { ...h, el: h.el + 26, half: h.half * 1.55, az: h.az - 14 } : { ...h, half: h.half * 1.2 });
  if (ch.id === 'airport') for (let i = 0; i < a.gables; i++) a.setGableLevel(i, 0);   // dark before every light-up (the page is kept between visits now)
  showFrame(ch.id); a.pause(false);
  const tl = gsap.timeline();
  tl.to(d.cam, { el: h.el, half: h.half, az: h.az, duration: 3.2, ease: from === 'above' ? 'land' : 'settle' }, 0);   // the same ease as the map camera's half of the dive (diveIn)
  tl.add(titleIn(ch), .9);
  tl.add(() => lightUp(ch), 1.1);
  tl.add(() => { drift?.kill(); drift = gsap.to(d.cam, { az: h.az + 4, duration: 16, ease: 'sine.inOut', yoyo: true, repeat: -1 }); });
  return tl;
}
function lightUp(ch) {
  const a = frames.get(ch.id).api;
  if (ch.id === 'airport') {   // the user's choice: a gradual light-up, west → east, each gable easing on
    for (let i = 0; i < a.gables; i++) { const o = { v: 0 }; gsap.to(o, { v: 1, duration: 1.2, delay: i * .35, ease: 'power2.inOut', onUpdate: () => a.setGableLevel(i, o.v) }); }
  } else if (a.cascade) a.cascade(true); else if (a.lamps) a.lamps(true);
}

// ── going to a landmark ──────────────────────────────────────────────────────
async function go(ch) {
  if (!ch.live) { toast(ch.kind + ' · being modelled'); return; }
  if (state === 'loading' || state === 'intro' || busy || ch === cur) return;
  busy = true;
  try {
    const leaving = cur, wasExplore = state === 'explore';
    if (wasExplore) { if (EMBED) leaveExploreQuiet(); else await exitExplore(true); }
    drift?.kill(); setDot(ch);
    if (EMBED) await veilTransition(leaving, ch);
    else await droneTransition(leaving, ch);   // matched-camera dissolve (cloudTransition kept below, unused)
    cur = ch; state = 'hero'; trimFrames([ch.id, nextLive(ch).id]); preloadNext(ch); backToMap(true); if (!EMBED) gsap.to(['#map', '#dots'], { autoAlpha: 1, duration: .8 });
  } catch (e) { fail(e);
    const bad = frames.get(ch.id); if (bad && !bad.api) { bad.el.remove(); frames.delete(ch.id); }   // forget the failed page, so another try can work
    if (!EMBED && atlas && state !== 'hero') { try { gsap.killTweensOf(atlas.cam); cur = null; setDot(null); atlas.setRunning(true); gsap.set('#sky', { opacity: 1, filter: 'none' }); gsap.set('#vignette', { opacity: .25 });
      await flyTo(home(), { dur: 3.6 }); atlas.grassAim(null); enterAtlas(); } catch (e2) { console.warn(e2); } }   // …and bring the visitor back over the map rather than leave it frozen
  } finally { busy = false; }
}
/** EMBED: the story draws the clouds (its fly-through, over this page). Ask it for a step and wait. */
const askStory = type => new Promise(res => {
  const h = e => { if (e.origin === location.origin && e.data?.type === type + ':done') { removeEventListener('message', h); res(); } };
  addEventListener('message', h); parent.postMessage({ type }, location.origin);
});
/** EMBED: the story's cloud transition between landmarks: we fly into its clouds over the old
 *  landmark, the model swaps while the view is all cloud, and we fly on out over the new one */
async function veilTransition(from, to) {
  const rec = loadFrame(to);
  const tl = gsap.timeline();
  if (from) { const d = frames.get(from.id).api.director; tl.to(d.cam, { el: '+=14', half: d.cam.half * 1.3, duration: 2.0, ease: 'power2.in' }, 0); }
  tl.add(titleOut(), 0);
  await Promise.all([tl, askStory('gmc:cover')]);
  pendingReset?.(); pendingReset = null;   // the old landmark leaves component mode out of sight
  sleepFrame(from);
  await rec;
  await Promise.all([arrive(to), askStory('gmc:clear')]);
}

/** clouds.mp4: we rise into an open sky and push forward through a field of bright cumulus — they swell and
 *  slide past the edges of the frame, blue sky between them — until one engulfs us in a soft white */
const FIELD = .4;                                               // how much of the sky is cumulus while we fly
function cloudsIn({ start = 0, dur = 3.6, fade = .9 } = {}) {
  const end = start - 3800;
  return gsap.timeline()
    .add(() => {   // set up when the timeline reaches this point, not when it's built (no invisible frames before the fade-in)
      Object.assign(fl.look, { cover: 0, fill: 0, erode: 0 }); fl.bank.front = start - 600; fl.bank.back = start - 20000;
      Object.assign(fl.cam, { px: 0, py: 1550, pz: start, tx: 0, ty: 1350, tz: start - 1000, fov: 58 });   // skimming the cumulus tops
      gsap.set('#fx', { opacity: 0, background: 'none' }); gsap.set(fl.sky, { opacity: 0 }); fl.setRunning(true);
    }, 0)
    .to('#fx', { opacity: 1, duration: fade, ease: 'power1.out' }, 0)
    .to(fl.sky, { opacity: 1, duration: fade * 1.2, ease: 'power1.inOut' }, 0)
    .to(fl.look, { cover: FIELD, duration: dur * .35, ease: 'power1.out' }, 0)
    // a steady dolly with a slight drift, sinking into the tops so the clouds swell and slide past the frame edges
    .to(fl.cam, { pz: end, tz: end - 1000, px: 260, tx: 420, py: 880, ty: 860, duration: dur, ease: 'power1.in' }, 0)
    .to(fl.look, { cover: .8, duration: dur * .3, ease: 'power2.in' }, dur * .7)
    .to(fl.look, { fill: 1, duration: dur * .25, ease: 'power2.in' }, dur * .75);
}
/** out of the white: we sink through the cloud base, the sky dissolves and the clouds thin over the landmark */
function cloudsOut() {
  const z = fl.cam.pz;
  return gsap.timeline()
    .to(fl.cam, { pz: z - 2600, tz: z - 3300, px: '+=200', tx: '+=200', py: -1000, ty: -1700, duration: 3.6, ease: 'power2.out' }, 0)
    .to(fl.look, { fill: 0, duration: 1.0, ease: 'power2.out' }, 0)
    .to(fl.look, { cover: FIELD, duration: 1.2, ease: 'power2.out' }, 0)
    .to(fl.sky, { opacity: 0, duration: 1.2, ease: 'power1.inOut' }, .5)
    .to(fl.look, { erode: .7, duration: 2.0, ease: 'power1.in' }, 1.2)
    .to('#fx', { opacity: 0, duration: .8, ease: 'power1.inOut' }, 2.6)
    .add(() => fl.setRunning(false));
}
/** going in (the user's choice): a cloud fly-through. From the map, the drone starts down toward the landmark
 *  and flies into the clouds; from a landmark, its camera rises into them. Inside the white the model swaps,
 *  then we sink out of the cloud base over the new landmark. */
async function cloudTransition(from, to) {
  const rec = loadFrame(to);
  backToMap(false); showAtlasUI(false);
  const tl = gsap.timeline().add(titleOut(), 0);
  if (from) { const d = frames.get(from.id).api.director; tl.to(d.cam, { el: '+=22', half: d.cam.half * 1.5, duration: 2.4, ease: 'power2.in' }, 0); }
  else {   // on the map: head for the landmark and start the descent as the clouds close in
    atlas.setInteractive(false);
    const v = atlas.viewOf(to.id, null, { distK: 4 }), c = atlas.cam;
    tl.add(flyTo({ ...v, az: c.az, el: Math.min(60, c.el + 12) }, { dur: 3.4, ease: 'power2.in' }), 0);
  }
  tl.add(cloudsIn(), .1)
    .add(() => { if (from) sleepFrame(from); else { atlas.setRunning(false); gsap.set('#sky', { opacity: 0 }); gsap.set('#vignette', { opacity: 1 }); } }, .1 + .9 * 1.2 + .05);   // the sky layer is opaque from here
  await tl;
  await rec;                                                    // (held inside the white cloud if it isn't ready yet)
  await gsap.timeline().add(arrive(to), 0).add(cloudsOut(), 0);
}
// ── the drone flight (map ⇄ landmark) ────────────────────────────────────────
/** the opening view: Gelephu's plain and foothills, every Gelephu landmark in frame (the dam is out west) */
const HOME = { tx: 1.4, ty: 0.45, tz: 56.6, az: 172, el: 31, dist: 19.5, fov: 30 };
/** HOME for this window: narrower windows (portrait) pull back so every Gelephu landmark stays in frame */
const home = () => { const H = atlas.views.home; return { ...H, dist: H.dist * Math.max(1, 1.5 / (innerWidth / innerHeight)) }; };   // v7 map: the approved sky view (the HOME / COUNTRY numbers above were the old map's)
/** the country from the south: where the opening flight starts */
const COUNTRY = { tx: 3.95, ty: 0.4, tz: 50, az: 180, el: 38, dist: 120, fov: 30 };
const shortAz = (from, to) => from + ((((to - from) % 360) + 540) % 360 - 180);
/** one continuous aerial move on the map: the target slides across, the drone climbs over long hops and turns
 *  the short way round, then settles. Distance-scaled, never a cut. */
function flyPath(v, climb = true) {
  const c = atlas.cam, s = { ...c }, dx = v.tx - s.tx, dz = v.tz - s.tz, hop = Math.hypot(dx, dz), az1 = shortAz(s.az, v.az);
  const lift = climb ? Math.min(70, hop * 0.7) : 0, tilt = climb ? Math.min(14, hop * 0.45) : 0;
  return { D: Math.min(6.5, 2.4 + hop / 25), set(t) {
    const arc = Math.sin(Math.PI * t), m = t * t * (3 - 2 * t);
    c.tx = s.tx + dx * m; c.tz = s.tz + dz * m; c.ty = s.ty + (v.ty - s.ty) * m;
    c.az = s.az + (az1 - s.az) * t; c.el = s.el + (v.el - s.el) * t + tilt * arc;
    c.dist = Math.exp(Math.log(s.dist) + (Math.log(v.dist) - Math.log(s.dist)) * t) + lift * arc; c.fov = s.fov + (v.fov - s.fov) * t;
  } };
}
function flyTo(v, { dur, ease = 'sine.inOut', climb = true } = {}) {
  const P = flyPath(v, climb), o = { t: 0 };
  return gsap.to(o, { t: 1, duration: dur ?? P.D, ease, onUpdate: () => P.set(o.t) });
}
/** the flight toward a landmark as ONE unbroken move with the dive that follows: it eases off from rest, and at half way looks
 *  whether the landmark's page is built. If it is, the drone does not brake: it carries its speed straight into the dive
 *  (resolves true). If not, it eases to rest over the landmark and waits there (resolves false). */
function approachTo(v, ready) {
  const P = flyPath(v), o = { t: 0 }; let carry = null;
  return new Promise(res => { const tw = gsap.to(o, { t: 1, duration: P.D * 1.2, ease: 'none',
    onUpdate: () => { const t = o.t; if (t >= .5 && carry === null) carry = !!ready();
      const u = t < .5 ? 2 * t * t : carry ? Math.min(1, 2 * t - .5) : 1 - 2 * (1 - t) * (1 - t); P.set(u);
      if (carry && u >= 1) { tw.kill(); res(true); } },
    onComplete: () => res(false) }); });
}
/** a landmark's map view lined up with its page's arrival view (the page starts 26° higher, 14° round) */
/** the page model's footprint centre and floor (metres): the map's copy of the model is centred there */
function modelBase(ch) {
  if (ch._base !== undefined) return ch._base;
  const a = frames.get(ch.id)?.api, B3 = a?.stage?.THREE?.Box3; if (!B3 || !a.root) return (ch._base = null);
  const b = new B3().setFromObject(a.root); return (ch._base = { x: (b.min.x + b.max.x) / 2, y: b.min.y, z: (b.min.z + b.max.z) / 2 });
}
const diveView = (ch, hero, distK) => atlas.viewOf(ch.id, hero, { distK, elAdd: 26, azAdd: -14,
  metres: frames.get(ch.id)?.api?.director.distFor(hero.half * 1.55, hero.fov ?? 30) ?? 0, base: modelBase(ch) });
function backToMap(on) {
  if (EMBED) return;
  $('#back').classList.toggle('on', on); $('#back .txt').innerHTML = 'Back to<br>the map';
  gsap.to('#back', { opacity: on ? 1 : 0, duration: .6 });
}
function showAtlasUI(on) {
  if (on) gsap.to('#map', { autoAlpha: 0, duration: .8 });               // the small 2D map is for inside a landmark
  if (on) gsap.to('#dots', { autoAlpha: 0, duration: .8 });               // no markers or text over the map (back on arrival)
  showPins(on);
}
// experiment_1, 2026-12-13: a small diamond pin floats over each landmark on the map; hovering one opens it and shows the landmark's name; a click goes in
let pins = null, PV = null;
function showPins(on) {
  if (EMBED || !atlas) return;
  if (!pins) { const box = document.createElement('nav'); box.id = 'pins'; box.setAttribute('aria-label', 'Landmarks on the map'); document.body.appendChild(box);
    pins = CHAPTERS.filter(c => c.live && atlas.marks.get(c.id)).map(c => { const b = document.createElement('button'); b.type = 'button';
      const name = c.dot.replace(/<br>/g, ' '); b.setAttribute('aria-label', name); b.innerHTML = `<span class="gem"><i></i></span><span class="nm">${name}</span>`;
      b.onclick = () => { if (state === 'atlas') { hinted = true; go(c); } }; box.appendChild(b); return { b, m: atlas.marks.get(c.id) }; });
    PV = pins[0]?.m.center.clone(); if (!PV) return;
    gsap.ticker.add(() => { if (state !== 'atlas' && box.style.visibility === 'hidden') return;
      const cp = atlas.camera.position;
      for (const { b, m } of pins) { let dx = m.center.x - cp.x, dz = m.center.z - cp.z; const L = Math.hypot(dx, dz) || 1, off = m.radius * 1.05 + .55;   // the pin stands just behind its landmark (further from the eye), so the structure itself stays in view
        PV.set(m.center.x + dx / L * off, m.top * .6, m.center.z + dz / L * off).project(atlas.camera);
        b.style.transform = `translate(${((PV.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - PV.y) / 2 * innerHeight).toFixed(1)}px)`; b.style.display = PV.z < 1 ? '' : 'none'; } }); }
  gsap.to('#pins', { autoAlpha: on ? 1 : 0, duration: on ? .9 : .35, overwrite: true });
}
let hinted = false;
/** rise out of a landmark: its camera climbs away while the map (in the same place, same angle) fades in over it */
/** the landmark page's sun, as a direction on the map (the model is turned by its heading, like viewOf) */
function sunOf(ch) {
  let L = null; frames.get(ch.id).api.stage.scene.traverse(o => { if (o.isDirectionalLight && !L) L = o; });
  if (!L) return null;
  const dx = L.position.x - L.target.position.x, dy = L.position.y - L.target.position.y, dz = L.position.z - L.target.position.z;
  const h = Math.hypot(dx, dz), n = Math.hypot(h, dy) || 1, t = Math.atan2(dx, -dz) - (atlas.marks.get(ch.id).yaw || 0) * Math.PI / 180;
  return { x: Math.sin(t) * h / n, y: dy / n, z: -Math.cos(t) * h / n };
}
let SUN_HOME = null;
/** swing the map's sun (shadows turn and lengthen) so both scenes are lit from the same side at the hand-over */
function sunTo(v, duration) {
  const s = atlas.sunDir; SUN_HOME ??= s.clone(); v ??= SUN_HOME;
  return gsap.to(s, { x: v.x, y: v.y, z: v.z, duration, ease: 'sine.inOut', onUpdate: () => s.normalize() });
}
const DUSK = 'brightness(.5) saturate(.6) blur(3px)', DAY = 'brightness(1) saturate(1) blur(0px)';   // the map graded toward the landmark's dusk for the hand-over
/** the rise hands the map camera on while it is still gliding (the landmark is already out of sight at 2.35 s): the next
 *  flight starts from that glide instead of from a standstill. The rise's light and sky changes play on underneath. */
const riseHandover = rise => new Promise(res => rise.call(() => { gsap.killTweensOf(atlas.cam); res(); }, null, 2.35));
function riseOut(from) {
  const a = frames.get(from.id).api, d = a.director, v = diveView(from, d.hero, 2.6);
  a.pause(false);   // restarts the page's own frame-rate check, so the cross-fade's heavy frames cannot push it to low quality
  Object.assign(atlas.cam, { ...v, az: v.az + 14 + (d.cam.az - d.hero.az), el: Math.min(80, d.cam.el + 22) }); atlas.setRunning(true);
  gsap.set('#sky', { opacity: 0, filter: DUSK }); gsap.to('#map', { autoAlpha: 0, duration: .6 });
  SUN_HOME ??= atlas.sunDir.clone(); const sv = sunOf(from); if (sv) atlas.sunDir.set(sv.x, sv.y, sv.z);
  return gsap.timeline()
    .add(sunTo(null, 2.6), 1.0)
    .to(d.cam, { el: '+=24', half: d.cam.half * 1.7, duration: 2.2, ease: 'power2.in' }, 0)
    .add(exposure(a, 1.6, 2.0), .2)                                        // the landmark brightens toward daylight as it leaves
    .to('#sky', { opacity: 1, duration: 1.7, ease: 'sine.inOut' }, .5)
    .to('#vignette', { opacity: .25, duration: 2.2, ease: 'sine.inOut' }, .5)
    .to('#sky', { filter: DAY, duration: 2.4, ease: 'sine.inOut' }, .9)
    .to(atlas.cam, { dist: v.dist * 3.2, el: '-=8', duration: 2.8, ease: 'power2.out' }, .5)
    .add(() => { sleepFrame(from); a._k = 1; a.setExposure(1); }, 2.3)
    .add(() => gsap.set('#sky', { filter: 'none' }), 3.4);
}
/** the dive: the drone arrives at speed, then the map camera and the landmark's own camera make the SAME move
 *  (26° down, 14° round, 1.55× closer, same ease) while one dissolves into the other; the map dims toward dusk
 *  before the swap and the landmark starts bright and settles, so light and shade change gradually */
/** map → landmark as ONE curve (the landmark's page is already built): the camera leaves from rest, crosses the map and comes down to the
 *  dive's first frame without ever stopping, arriving there with exactly the speed, tilt rate and turn rate the dive begins with. Velocity is
 *  continuous by construction, so there is no seam to tune. The last second of it is the dive's lead-in (light, sun, dusk). */
function glideDive(ch, r) {
  const h = r.api.director.hero, v = diveView(ch, h, 2.4), P = flyPath(v), c = atlas.cam, o = { t: 0 }, D = P.D + .9, tau = Math.min(1.3, D * .45), LEAD = 1.0;
  const k = LAND0 / 3.2, rate = { el: -26 * k, az: 14 * k, ld: -Math.log(1.55) * k };   // what the dive's first instant asks for, per second
  const leg = gsap.to(o, { t: 1, duration: D, ease: 'none', onUpdate: () => { const t = o.t;
    P.set(t * t * t * (t * (6 * t - 15) + 10));                                              // soft away, soft in
    const q = (t * D - (D - tau)) / tau; if (q > 0) { const w = q * q * (q - 1) * tau; c.el += rate.el * w; c.az += rate.az * w; c.dist *= Math.exp(rate.ld * w); } } });   // …and the hand-over speed, blended in over the last moment
  return gsap.timeline().add(leg, 0).add(diveIn(ch, r, 'glide'), D - LEAD);
}
function diveIn(ch, r, moving = false) {
  const a = r.api, h = a.director.hero, v = diveView(ch, h, 2.4), c = atlas.cam, T = moving ? 1.0 : 1.6, D = 3.2, tl = gsap.timeline();   // arriving at speed: a shorter lead-in, so the pace carries through
  gsap.set('#sky', { filter: DAY }); a._k = 1.6; a.setExposure(1.6);
  if (moving !== 'glide') tl.to(c, { tx: v.tx, ty: v.ty, tz: v.tz, az: shortAz(c.az, v.az), el: v.el, fov: v.fov, dist: v.dist, duration: T, ease: moving ? 'pass' : 'power2.in' }, 0);   // ('glide': glideDive is already bringing the camera here)
  return tl
    .to(c, { el: v.el - 26, az: '+=14', dist: v.dist / 1.55, duration: D, ease: 'land' }, T)
    .add(arrive(ch, { from: 'above' }), T)
    .fromTo('#sky', { filter: DAY }, { filter: DUSK, duration: T + .7, ease: 'sine.inOut', immediateRender: false }, .2)   // explicit start: a rise still finishing underneath may have left the filter at 'none'
    .add(sunTo(sunOf(ch), T + .5), 0)
    .to('#vignette', { opacity: 1, duration: 2.6, ease: 'sine.inOut' }, T - .6)
    .to('#sky', { opacity: 0, duration: 1.9, ease: 'sine.inOut' }, T + .05)
    .add(exposure(a, 1, 2.8), T + .3)
    .add(() => { atlas.setRunning(false); gsap.set('#sky', { filter: 'none' }); }, T + 2.0);
}
async function droneTransition(from, to) {
  const rec = loadFrame(to);
  atlas.setInteractive(false); showAtlasUI(false); backToMap(false);
  const out = titleOut(); let rise = null;
  if (from) rise = riseOut(from); else atlas.setRunning(true);
  if (rise) await riseHandover(rise); else await out;
  atlas.grassAim(atlas.marks.get(to.id)?.center);   // the grass grows at the landing place during the flight
  // across the map toward the landmark (its page builds meanwhile); the drone keeps a slow orbit if it isn't ready
  const known = frames.get(to.id)?.api?.director?.hero;
  const m = atlas.marks.get(to.id), c = atlas.cam;
  const approach = known ? diveView(to, known, 7) : { ...atlas.viewOf(to.id, null, { distK: 7 }), az: c.az, el: Math.max(30, Math.min(58, c.el)) };
  if (frames.get(to.id)?.api && m) { const r = await rec; r.api.warm?.(); await glideDive(to, r); return; }   // the usual case now that every page is built ahead: one unbroken curve
  const moving = await approachTo(approach, () => frames.get(to.id)?.api);
  let hold = null;
  if (!frames.get(to.id)?.api) { hold = gsap.timeline().to(c, { az: '+=40', duration: 16, ease: 'sine.in' }).to(c, { az: '+=360', duration: 91.7, ease: 'none', repeat: -1 }); }   // a slow orbit that eases off from rest and then simply keeps its pace
  const r = await rec; hold?.kill(); r.api.warm?.();   // one hidden frame first, so the dissolve never shows an unrendered (black) landmark
  if (!m) throw new Error('no map model for ' + to.id);
  await diveIn(to, r, moving);
}
/** back to the map: rise out of the landmark, pull back over Gelephu, hand the map over */
async function toAtlas() {
  if (EMBED || busy || state !== 'hero') return; busy = true; drift?.kill();
  try {
    backToMap(false);
    const from = cur;
    titleOut(); await riseHandover(riseOut(from));
    cur = null; setDot(null);
    const H = home(); await flyTo({ ...H, tx: (H.tx * 2 + atlas.cam.tx) / 3, tz: (H.tz * 2 + atlas.cam.tz) / 3 }, { dur: 3.6 });
    atlas.grassAim(null); enterAtlas();
  } catch (e) { fail(e); } finally { busy = false; }
}
function enterAtlas() { state = 'atlas'; atlas.setInteractive(true); showAtlasUI(true); atlas.onUser(() => { lastUser = performance.now(); }); lastUser = performance.now(); warmAll(); }

// ── component mode (the video) ───────────────────────────────────────────────
function exposure(a, to, dur) { const o = { k: a._k ?? 1 }; return gsap.to(o, { k: to, duration: dur, ease: 'power2.inOut', onUpdate: () => { a._k = o.k; a.setExposure(o.k); } }); }
async function enterExplore() {
  if (busy || state !== 'hero') return; busy = true; state = 'explore'; drift?.kill();
  const a = api(), d = a.director, comps = d.components;
  $('#cats .head').textContent = cur.kind;
  $('#cats ul').innerHTML = comps.map((c, i) => `<li><button type="button" data-i="${i}">${c.label}</button></li>`).join('');
  $$('#cats li button').forEach(b => b.onclick = () => { if (!busy) { busy = true; focusCat(+b.dataset.i).finally(() => { busy = false; }); } });
  const tl = gsap.timeline();
  tl.add(titleOut(), 0).add(exposure(a, .06, .45), 0).add(() => { coverLight(a, false); d.enterComponents(); }, .45).add(exposure(a, 1, .7), .47)
    .to(d.cam, { ...d.overview, duration: 1.9, ease: 'cinema' }, .2)
    .fromTo('#cats', { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: 1, ease: 'settle' }, .9)
    .fromTo('#cats li', { x: -14, opacity: 0 }, { x: 0, opacity: 1, duration: .8, stagger: .06, ease: 'settle' }, 1)
    .to('#back', { opacity: 1, duration: .6 }, 1.1);
  $('#cats').classList.add('on'); $('#back').classList.add('on'); $('#back .txt').innerHTML = 'Back to<br>the overview';
  await tl; await focusCat(0); busy = false;
}
async function focusCat(i) {
  const a = api(), d = a.director, c = d.components[i]; if (!c) return;
  const prev = handles.slice(); catIdx = i;
  // rail: the dot slides along the line; the active label brightens
  const li = $$('#cats li')[i], railTop = $('#cats .rail').getBoundingClientRect().top;
  $$('#cats li').forEach((l, k) => l.classList.toggle('on', k === i));
  gsap.to('#cats .slider', { y: li.getBoundingClientRect().top + li.offsetHeight / 2 - railTop - 3.5, duration: .9, ease: 'settle' });
  const tl = gsap.timeline();
  // 1 · old outlines thin out and fade first
  for (const h of prev) { const o = { v: 1 }; tl.to(o, { v: 0, duration: .45, ease: 'power2.in', onUpdate: () => h.setOpacity(o.v), onComplete: () => d.clear(h) }, 0); }
  handles = [];
  // 2 · the camera glides and turns to the component (one continuous move, slight FOV breathing)
  tl.to(d.cam, { az: c.view.az, el: c.view.el, tx: c.view.tx, ty: c.view.ty, tz: c.view.tz, half: c.view.half, duration: 2.2, ease: 'power3.inOut' }, .1)
    .to(d.cam, { keyframes: [{ fov: 33, duration: 1.1, ease: 'sine.in' }, { fov: 30, duration: 1.1, ease: 'sine.out' }] }, .1);
  // 3 · stats: old lines slide down and fade, new ones rise in
  tl.to('#stat .lines > *', { y: 22, opacity: 0, duration: .35, ease: 'power2.in', stagger: .05 }, 0)
    .add(() => { $('#stat .big').textContent = c.stat.big; $('#stat .small').textContent = c.stat.small; }, .4)
    .to('#stat', { opacity: 1, duration: .4 }, .4)
    .fromTo('#stat .lines > *', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .9, stagger: .08, ease: 'settle' }, 1.35);
  // 4 · new outlines draw on along the component, then brighten into their glow
  tl.add(() => { const h = d.show(c.id); if (!h) return; handles.push(h); h.setOpacity(.55); const o = { p: 0, op: .55 };
    gsap.to(o, { p: 1, duration: 1.7, ease: 'power2.inOut', onUpdate: () => h.setProgress(o.p) });
    gsap.to(o, { op: 1, duration: .8, delay: 1.3, ease: 'power1.out', onUpdate: () => h.setOpacity(o.op) }); }, .7);
  await tl;
}
/** EMBED: from a component view straight into the clouds; the old landmark is reset under cover */
let pendingReset = null;
function leaveExploreQuiet() {
  const a = api(), d = a.director, hs = handles;
  handles = []; catIdx = -1; $('#cats').classList.remove('on'); $('#back').classList.remove('on');
  gsap.to(['#cats', '#stat', '#back'], { opacity: 0, duration: .45 });
  pendingReset = () => { for (const h of hs) d.clear(h); d.exitComponents(); a._k = 1; coverLight(a, true); a.setExposure?.(1); };
}
async function exitExplore(quick = false) {
  const a = api(), d = a.director;
  const tl = gsap.timeline();
  for (const h of handles) { const o = { v: 1 }; tl.to(o, { v: 0, duration: .35, onUpdate: () => h.setOpacity(o.v), onComplete: () => d.clear(h) }, 0); }
  handles = []; catIdx = -1; $('#cats').classList.remove('on'); $('#back').classList.remove('on');
  tl.to(['#cats', '#stat', '#back'], { opacity: 0, duration: .45 }, 0)
    .add(exposure(a, .06, .4), .1).add(() => { d.exitComponents(); coverLight(a, true); }, .5).add(exposure(a, 1, .7), .52);
  if (!quick) tl.to(d.cam, { ...d.hero, duration: 2.0, ease: 'cinema' }, .3).add(titleIn(cur), 1.2)
    .add(() => { drift?.kill(); drift = gsap.to(d.cam, { az: d.hero.az + 4, duration: 16, ease: 'sine.inOut', yoyo: true, repeat: -1 }); });
  await tl; state = 'hero'; if (!quick) backToMap(true);
}

// ── input: scroll / swipe / keys step through the story ──────────────────────
function step(dirn) {
  if (busy) return;
  if (state === 'intro' || state === 'atlas') return;
  if (state === 'hero') { if (dirn > 0) enterExplore(); else toAtlas(); return; }
  if (state === 'explore') {
    const n = api().director.components.length;
    if (dirn > 0) { if (catIdx < n - 1) { busy = true; focusCat(catIdx + 1).finally(() => { busy = false; }); } else go(nextLive(cur)); }
    else { if (catIdx > 0) { busy = true; focusCat(catIdx - 1).finally(() => { busy = false; }); } else { busy = true; exitExplore().finally(() => { busy = false; }); } }
  }
}
window.Observer.create({ target: window, type: 'wheel,touch', wheelSpeed: -1, tolerance: 12, preventDefault: false,
  onUp: () => step(1), onDown: () => step(-1) });   // wheelSpeed −1: wheel down = forward
addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); step(-1); }
  else if (e.key === 'Escape') { if (state === 'explore' && !busy) { busy = true; exitExplore().finally(() => { busy = false; }); } else if (state === 'hero') toAtlas(); }
  else if (e.key === 'ArrowRight' && state !== 'intro' && state !== 'loading') go(cur ? nextLive(cur) : LIVE[0]);
});
$('#explore').onclick = () => enterExplore();
$('#back').onclick = () => { if (busy) return; if (state === 'explore') { busy = true; exitExplore().finally(() => { busy = false; }); } else if (state === 'hero') toAtlas(); };

// ── the opening: the map fades up over the country and the drone glides down onto Gelephu ──
async function startAtlas() {
  state = 'intro';
  Object.assign(atlas.cam, atlas.views.country); atlas.setRunning(true);
  await gsap.timeline().to('#sky', { opacity: 1, duration: 1.6, ease: 'power1.inOut' }, 0)
    .add(flyTo(home(), { dur: 6.5, ease: 'power2.inOut', climb: false }), .2);
  enterAtlas();
}

const EMBED_DONE = Symbol('embed');
/** EMBED: the first landmark rises out of the story's clouds (the story clears its clouds over it). */
async function startEmbedded() {
  if (state !== 'intro' || busy) return; busy = true;
  try {
    const first = LIVE[0]; cur = first; setDot(first);
    await loadFrame(first);
    await arrive(first, { from: 'above' });
    state = 'hero'; preloadNext(first);
  } catch (e) { fail(e); } finally { busy = false; }
}
// ── boot ─────────────────────────────────────────────────────────────────────
try {
  $$('#ideas button').forEach(b => { b.setAttribute('aria-pressed', String(+b.dataset.intro === INTRO)); b.onclick = () => { location.search = '?intro=' + b.dataset.intro; }; });
  buildDots();
  const lap = n => console.info(`[UI] ${n}: ${(performance.now() / 1000).toFixed(2)} s`);   // load timing
  // A static map in the corner (the interactive mini-map is retired): no picking, no expand.
  $('#map').classList.add('static'); corner = createCornerMap($('#map-gl'), 'ui/gmc-map.svg');
  $('#map-tip')?.remove(); $('#map .hint')?.remove();
  placeMap(false); addEventListener('resize', () => placeMap(state === 'map' || $('#map').classList.contains('big')));
  gsap.set(['#cats', '#stat', '#back'], { opacity: 0 }); gsap.set('#explore', { autoAlpha: 0 });

  // standalone: the loader waits for the Bhutan map, then the opening flight; each landmark builds when chosen.
  if (EMBED) {
    // Inside the Gelephu story: no gate, no welcome and no cloud-sea intro. The story's own clouds
    // part straight onto the first landmark, and it draws the clouds between landmarks too.
    $('#loader').remove(); state = 'intro';
    $('#top').style.display = 'none';   // the story carries no title bar
    addEventListener('message', e => { if (e.origin === location.origin && e.data?.type === 'gmc:start') startEmbedded(); });
    loadFrame(LIVE[0]).then(() => {
      if (parent !== window) parent.postMessage({ type: 'gmc:ready' }, location.origin);
    }).catch(fail);
    throw EMBED_DONE;
  }
  // the loading screen's progress is Gelephu itself filling west to east: the edge follows the real loading, never faster than a steady ~5.5 s sweep, and eases along
  let pc = 0, shown = 0, fillT = performance.now(), opened = false; const bar = () => {};
  // first the wide map of the region zooms in onto the loading picture (the 3D map is already loading underneath); then Gelephu fills
  const lmEl = $('#loader .lm');
  createRegionZoom($('#loader'), lmEl).then(z => z.play()).catch(e => { console.warn('region zoom skipped:', e); gsap.to(lmEl, { opacity: 1, duration: .6 }); })
    .finally(() => { opened = true; });
  const fillEl = $('#loader .lm .fill'), fillDone = new Promise(res => { const tick = now => { if (!fillEl?.isConnected) return res();
    if (!opened) { fillT = now; requestAnimationFrame(tick); return; }   // the fill waits for the zoom to land
    const dt = Math.min(.1, (now - fillT) / 1000); fillT = now; shown = Math.min(pc, shown + dt / 5.5, 1); const e = shown * shown * (3 - 2 * shown);   // soft start and soft finish
    fillEl.style.setProperty('--edge', ((879 + (1056 - 879) * e) / 1920 * 100).toFixed(3) + '%'); if (shown >= 1) return res(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  // (the cloud fly-through renderer is no longer built: that transition was retired, and it cost a second WebGL context and a wait at every start)
  atlas = await createBhutanMap($('#sky'), { base: 'map/', onProgress: f => { pc = .3 + f * .7; bar(); } });

  atlas.onPick(key => { if (state !== 'atlas') return; hinted = true; const ch = CHAPTERS.find(c => c.id === key); if (ch) go(ch); });
  lap('map ready');
  gsap.set('#map', { autoAlpha: 0 }); gsap.set('#sky', { opacity: 0 });
  // experiment_1: the loading screen is the user's static map picture; it stays at least ~6 s, then fades, and the old opening follows (high over the country, gliding down)
  pc = 1; await fillDone; await new Promise(r => setTimeout(r, 450));   // Gelephu is full: hold a beat, then go
  // no dark frame between the picture and the map: under the picture lies a bank of soft white cloud, the same pale tone as the paper. The picture
  // fades into the cloud; the 3D map is already running behind it; then the cloud drifts apart and thins, and the old opening glide is under way.
  const veil = document.createElement('div'); veil.id = 'cloudveil'; let cs = 7; const cr = () => (cs = (cs * 16807) % 2147483647) / 2147483647;
  veil.innerHTML = '<div class="base"></div>' + Array.from({ length: 16 }, (_, i) => { const w = 46 + cr() * 50;
    return `<i style="left:${-25 + cr() * 105}vw;top:${-30 + cr() * 105}vh;width:${w}vw;height:${w * (.42 + cr() * .2)}vw;opacity:${(.75 + cr() * .25).toFixed(2)}" data-d="${i % 2 ? 1 : -1}"></i>`; }).join('');
  document.body.appendChild(veil);
  const puffs = [...veil.querySelectorAll('i')]; puffs.forEach(p => gsap.to(p, { x: (cr() - .5) * 60, y: (cr() - .5) * 24, duration: 5 + cr() * 4, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  gsap.set('#vignette', { opacity: .25 }); gsap.set('#dots', { autoAlpha: 0 });
  state = 'intro'; Object.assign(atlas.cam, atlas.views.country); atlas.setRunning(true); gsap.set('#sky', { opacity: 1 });   // the map is live behind the cloud before the picture goes
  await gsap.to('#loader', { opacity: 0, duration: 1.3, ease: 'power1.inOut' }); $('#loader').remove();
  await new Promise(r => setTimeout(r, 150));
  const tl = gsap.timeline().to('#cloudveil .base', { opacity: 0, duration: 1.1, ease: 'power1.inOut' }, 0)
    .add(flyTo(home(), { dur: 6.5, ease: 'power2.inOut', climb: false }), .3);
  puffs.forEach(p => { gsap.killTweensOf(p); tl.to(p, { x: `+=${p.dataset.d * (45 + cr() * 45)}vw`, y: `+=${(cr() - .5) * 20}vh`, scale: 1.5, opacity: 0, duration: 1.4 + cr() * .6, ease: 'power1.inOut' }, cr() * .3); });
  tl.call(() => veil.remove(), null, 2.4);
  await tl; enterAtlas();
} catch (e) { if (e !== EMBED_DONE) fail(e); }

window.__ui = { get atlas() { return atlas; }, get state() { return state; }, get cur() { return cur?.id; }, get catIdx() { return catIdx; }, go: id => go(CHAPTERS.find(c => c.id === id)), step, toAtlas, enterExplore, focusCat, exitExplore, frames, get atlas() { return atlas; }, get fl() { return fl; } };
