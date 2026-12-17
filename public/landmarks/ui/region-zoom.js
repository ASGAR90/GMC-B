// The loading screen's opening: a wide map of the region (the Gulf to Indonesia), drawn in the same hand as the loading picture (dashed borders
// that warm to rust near Bhutan, a white Bhutan, a rust pin, spaced grey labels), zooming in until it lands exactly on the loading picture,
// which then takes over. All coordinates are in the loading picture's own frame (1920 x 1080, Web Mercator), so the landing is exact.
const FRAME_W = 1920, B = [956.8, 468], PIN = { x: 1001.72, base: 558.53, top: 488.39 };
const lerp = (a, b, t) => a + (b - a) * t, clamp01 = t => Math.min(1, Math.max(0, t)), smooth = t => (t = clamp01(t)) * t * (3 - 2 * t);

export async function createRegionZoom(loader, lm) {
  const data = await fetch(new URL('./region-map.json?v=2', import.meta.url)).then(r => r.json());
  await Promise.race([document.fonts.load('500 40px Jost'), new Promise(r => setTimeout(r, 1500))]);
  const cv = document.createElement('canvas'); cv.className = 'region'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0';
  loader.insertBefore(cv, lm);
  const ctx = cv.getContext('2d'), borders = new Path2D(data.borders), bhutan = new Path2D(data.bhutan);
  let W, H, dpr, kF;   // kF: screen px per frame unit once landed (the loading picture is shown cover-fit, 16:9)
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); kF = Math.max(W, H * 16 / 9) / FRAME_W; };
  size();
  const [x0, y0, x1, y1] = data.wide, cW = [(x0 + x1) / 2, (y0 + y1) / 2];

  // label sizes and letter spacing are measured from the loading picture's own lettering, so the hand-over does not jump
  ctx.font = '500 100px Jost'; const capPer100 = ctx.measureText('H').actualBoundingBoxAscent || 70;
  const near = Object.entries(data.near).filter(([n]) => n !== 'GELEPHU').map(([name, [a, b, c, d]]) => ({ name, cx: (a + c) / 2, cy: (b + d) / 2, cap: d - b, w: c - a }));
  const ref = near.find(l => l.name === 'NEPAL');
  const fit = (name, cap, w) => { const fs = cap / capPer100 * 100; ctx.font = `500 ${fs}px Jost`; ctx.letterSpacing = '0px'; const w0 = ctx.measureText(name).width; return { fs, ls: (w - w0) / Math.max(1, name.length - 1) }; };
  const nf = fit(ref.name, ref.cap, ref.w), lsPerFs = nf.ls / nf.fs;
  for (const l of near) Object.assign(l, fit(l.name, l.cap, l.w));
  const wide = Object.entries(data.labels).map(([name, [x, y]]) => ({ name, x, y, fs: nf.fs, ls: nf.fs * lsPerFs }));

  // the camera: u = 0 wide, 1 landed. Scale moves evenly in log space; the centre moves in step with it, so nothing swims across the screen
  const cam = u => { const sW = kF * FRAME_W / (x1 - x0), s = Math.exp(lerp(Math.log(sW), Math.log(kF), u));
    const f = (1 / s - 1 / kF) / (1 / sW - 1 / kF); return { s, cx: 960 + (cW[0] - 960) * f, cy: 540 + (cW[1] - 540) * f }; };

  const text = (str, x, y, fs, ls, color, alpha, k) => { if (alpha <= .005) return; ctx.globalAlpha = alpha; ctx.fillStyle = color;
    ctx.font = `500 ${fs * k}px Jost`; ctx.letterSpacing = `${ls * k}px`; const w = ctx.measureText(str).width - ls * k;
    ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x - w / 2, y + fs * k * capPer100 / 200); ctx.globalAlpha = 1; };

  function draw(u) {
    const { s, cx, cy } = cam(u), m = s / kF, P = (x, y) => [W / 2 + (x - cx) * s, H / 2 + (y - cy) * s];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#FAF7EE'; ctx.fillRect(0, 0, W, H);
    // borders and coasts: the loading picture's dashes (1.14 wide, 2.44 on / 2.44 off), grey far away, warming to rust close to Bhutan
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (W / 2 - cx * s), dpr * (H / 2 - cy * s));
    const g = ctx.createRadialGradient(B[0], B[1], 0, B[0], B[1], 760);
    g.addColorStop(0, '#AD4823'); g.addColorStop(.3, '#B4654A'); g.addColorStop(1, '#C3C3C3');
    ctx.strokeStyle = g; ctx.lineWidth = 1.145 * kF / s; ctx.setLineDash([2.44 * kF / s, 2.44 * kF / s]); ctx.lineCap = 'butt'; ctx.stroke(borders); ctx.setLineDash([]);
    // Bhutan: the picture's own outline, white, with its soft shadow
    const k = Math.max(.42, Math.sqrt(m));
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowOffsetY = 3.15 * kF * m * dpr; ctx.shadowBlur = 3.15 * kF * m * dpr;
    ctx.fillStyle = '#FCFCFC'; ctx.fill(bhutan); ctx.restore();
    ctx.strokeStyle = '#6F6F6F'; ctx.lineWidth = 2.364 * kF * k / s; ctx.lineJoin = 'round'; ctx.stroke(bhutan);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // labels: the wide set gives way to the picture's own set as we close in
    const farA = 1 - smooth((u - .3) / .25), nearA = smooth((u - .55) / .3);
    for (const l of wide) { const [x, y] = P(l.x, l.y); text(l.name, x, y, l.fs, l.ls, '#CACACA', farA, kF); }
    // places too small to see at this scale (Singapore): a small ring, with the name to its right
    for (const [name, [dx, dy]] of Object.entries(data.dots || {})) { if (farA <= .005) break; const [x, y] = P(dx, dy);
      ctx.globalAlpha = farA; ctx.fillStyle = '#FCFCFC'; ctx.strokeStyle = '#978E8E'; ctx.lineWidth = 1.2 * kF; ctx.beginPath(); ctx.arc(x, y, 4 * kF, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.font = `500 ${nf.fs * kF}px Jost`; ctx.letterSpacing = `${nf.fs * lsPerFs * kF}px`; const w = ctx.measureText(name).width - nf.fs * lsPerFs * kF;
      text(name, x + 11 * kF + w / 2, y, nf.fs, nf.fs * lsPerFs, '#CACACA', farA, kF); }
    for (const l of near) { if (l.name === 'BHUTAN') continue; const [x, y] = P(l.cx, l.cy);
      if (l.name === 'TIBET') text(l.name, x, y, l.fs, l.ls, '#978E8E', .48 * nearA, kF); else text(l.name, x, y, l.fs, l.ls, '#CACACA', nearA, kF); }
    // the pin at Gelephu, at its landed size the whole way (the eye's anchor); BHUTAN rides above it, then settles into its place on the picture
    const [px, py] = P(PIN.x, PIN.base), top = py - (PIN.base - PIN.top) * kF;
    ctx.fillStyle = '#CCCCCC'; ctx.beginPath(); ctx.ellipse(px, py, 12.61 * kF, 3.94 * kF, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.576 * kF; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - (PIN.base - 497.85) * kF); ctx.stroke();
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 3.15 * kF * dpr;
    ctx.fillStyle = '#AD4823'; ctx.beginPath(); ctx.arc(px, top, 9.457 * kF, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.strokeStyle = '#1C1C1C'; ctx.stroke();
    const bl = near.find(l => l.name === 'BHUTAN'), [bx, by] = P(B[0], B[1]), t = smooth((m - .2) / .8);
    // (from beside the pin head, on its left, to its place on the picture: a path that never crosses the pin)
    const wx = px - (bl.w / 2 + 18) * kF, wy = top, fx = bx + (bl.cx - B[0]) * s, fy = by + (bl.cy - B[1]) * s;
    text('BHUTAN', lerp(wx, fx, t), lerp(wy, fy, t), bl.fs, bl.ls, '#383838', .8, kF);
  }

  return {
    // runs the whole opening; resolves once the loading picture has taken over
    async play({ hold = .9, dur = 4.8 } = {}) {
      const st = { u: 0 }, follow = () => { const { s, cx, cy } = cam(st.u);   // the picture rides with the camera, so it can fade in before the landing
        lm.style.transform = `translate(-50%, -50%) translate(${(960 - cx) * s}px, ${(540 - cy) * s}px) scale(${s / kF})`; };
      const onResize = () => { size(); draw(st.u); follow(); }; addEventListener('resize', onResize);
      lm.style.opacity = 0; follow(); draw(0);
      await gsap.to(cv, { opacity: 1, duration: .6, ease: 'power1.out' });
      await gsap.timeline()
        .to(st, { u: 1, duration: dur, ease: 'power2.inOut', onUpdate: () => { draw(st.u); follow(); } }, hold)
        .to(lm, { opacity: 1, duration: dur * .16, ease: 'power1.inOut' }, hold + dur * .84);
      removeEventListener('resize', onResize); lm.style.transform = ''; cv.remove();
    },
  };
}
