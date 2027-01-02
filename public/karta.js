'use strict';
// Karta svijeta: crtanje teritorija, pomjeranje i uvećavanje, te animacije napada preko nje.
const MOTIF = { // uzorak svake imperije, polje 40 x 40
  romb: 'M20 2L38 20 20 38 2 20ZM20 12L12 20 20 28 28 20Z',
  sunce: 'M17 0h6v9h-6ZM17 31h6v9h-6ZM0 17h9v6H0ZM31 17h9v6h-9ZM20 11l9 9-9 9-9-9Z',
  stepenice: 'M0 0h10v10h10v10h10v10h10v10H30V30H20V20H10V10H0ZM30 0h10v10H30ZM0 30h10v10H0Z',
  dine: 'M0 14Q10 2 20 14T40 14V20Q30 8 20 20T0 20ZM0 34Q10 22 20 34T40 34V40Q30 28 20 40T0 40Z',
  zub: 'M0 12L10 2 20 12 30 2 40 12V20L30 10 20 20 10 10 0 20ZM0 32L10 22 20 32 30 22 40 32V40L30 30 20 40 10 30 0 40Z',
  val: 'M0 6h10v8h10V6h10v8h10v6H24v-8h-8v8H0ZM0 26h10v8h10v-8h10v8h10v6H24v-8h-8v8H0Z',
  pahulja: 'M18 2h4v12l10-6 2 4-10 6 10 6-2 4-10-6v14h-4V22L8 28l-2-4 10-6L6 12l2-4 10 6Z',
  krug: 'M20 4a16 16 0 100 32 16 16 0 000-32ZM20 10a10 10 0 110 20 10 10 0 010-20ZM20 16a4 4 0 100 8 4 4 0 000-8Z',
};
const NEUTRAL = '#8FA9AE';
const Karta = (() => {
  let svg, map, R = {}, box = { x: 0, y: 0, w: 1600 }, size = { w: 1, h: 1 }, onTap = () => {}, moved = false, anim = 0, fxc, fx, fxOn = false, sprites = [], P = new Cestice(260), last = 0, labels = () => {};
  const $ = s => document.querySelector(s);
  const H = () => box.w * size.h / size.w, unit = () => box.w / size.w; // jedinica karte po pikselu
  function init(m, empires) {
    map = m; svg = $('#map'); m.regions.forEach(r => { R[r.id] = r; });
    const hx = m.hex, hr = hx / Math.sqrt(3), ht = hr * 3;
    $('#defs').innerHTML = empires.map(e => `<pattern id="k-${e.id}" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="scale(.62)"><path fill="${e.color}" d="M0 0h41v41H0z"/><path d="${MOTIF[e.motif]}" fill-rule="evenodd" fill="#08222B" opacity=".16"/></pattern>`).join('')
      + `<pattern id="k-hex" width="${hx}" height="${ht}" patternUnits="userSpaceOnUse"><path fill="none" stroke="#06202A" stroke-opacity=".24" stroke-width="1" d="M0 ${hr * .5}L${hx / 2} 0L${hx} ${hr * .5}V${hr * 1.5}L${hx / 2} ${hr * 2}L0 ${hr * 1.5}ZM${hx / 2} ${hr * 2}V${ht}"/></pattern>`;
    const wrap = (a, b) => { // rute preko Tihog okeana izlaze s jedne i ulaze s druge strane karte
      if (Math.abs(a.x - b.x) < 800) return `M${a.x} ${a.y}L${b.x} ${b.y}`;
      const [l, r] = a.x < b.x ? [a, b] : [b, a], y = (l.y + r.y) / 2; return `M${l.x} ${l.y}L0 ${y}M${r.x} ${r.y}L1600 ${y}`;
    };
    svg.innerHTML = `<g id="grid">${[...Array(11)].map((_, i) => `<path d="M${(i + 1) * 133} -400V1220"/>`).join('')}${[...Array(7)].map((_, i) => `<path d="M-400 ${i * 130 + 20}H2000"/>`).join('')}</g>
      <path id="glowcoast" d="${m.coast}"/>${m.sea.map(([a, b]) => `<path class="sea" d="${wrap(R[a], R[b])}"/>`).join('')}
      <g id="cells">${m.regions.map(r => `<path class="cell" data-r="${r.id}" d="${r.path}"><title>${r.name}</title></path>`).join('')}</g>
      <path id="hexes" d="${m.coast}" fill="url(#k-hex)"/><g id="over"></g><g id="labels"></g><g id="top-layer"></g>`;
    fxc = $('#fx'); fx = fxc.getContext('2d');
    new ResizeObserver(resize).observe($('#mapbox')); resize();
    const pts = new Map(); let start = null;
    svg.addEventListener('pointerdown', e => { pts.set(e.pointerId, e); if (pts.size === 1) moved = false; start = snap(); });
    const snap = () => { const a = [...pts.values()]; return { a: a.map(e => ({ x: e.clientX, y: e.clientY })), box: { ...box }, d: a.length > 1 ? Math.hypot(a[0].clientX - a[1].clientX, a[0].clientY - a[1].clientY) : 0 }; };
    svg.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId) || !start) return; pts.set(e.pointerId, e);
      const a = [...pts.values()], dx = a[0].clientX - start.a[0].x, dy = a[0].clientY - start.a[0].y;
      if (!moved && a.length < 2 && Math.hypot(dx, dy) < 9) return;
      moved = true; cancelAnimationFrame(anim); try { svg.setPointerCapture(e.pointerId); } catch {}
      if (a.length > 1 && start.d) { const k = start.d / Math.max(20, Math.hypot(a[0].clientX - a[1].clientX, a[0].clientY - a[1].clientY)), r = svg.getBoundingClientRect(), cx = ((start.a[0].x + start.a[1].x) / 2 - r.left) / size.w, cy = ((start.a[0].y + start.a[1].y) / 2 - r.top) / size.h, w = lim(start.box.w * k, 260, 1700), h0 = start.box.w * size.h / size.w, h = w * size.h / size.w; set({ w, x: start.box.x + cx * (start.box.w - w), y: start.box.y + cy * (h0 - h) }); }
      else { const u = start.box.w / size.w; set({ w: start.box.w, x: start.box.x - dx * u, y: start.box.y - dy * u }); }
    });
    for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, e => { pts.delete(e.pointerId); start = pts.size ? snap() : null; });
    svg.addEventListener('click', e => { if (moved) { moved = false; return; } const r = svg.getBoundingClientRect(); onTap({ region: e.target.dataset.r, x: box.x + (e.clientX - r.left) * unit(), y: box.y + (e.clientY - r.top) * unit() }); });
    svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoom(e.deltaY > 0 ? 1.18 : 1 / 1.18, (e.clientX - r.left) / size.w, (e.clientY - r.top) / size.h); }, { passive: false });
  }
  function resize() { const b = $('#mapbox').getBoundingClientRect(); if (!b.width || !b.height) return; const first = size.w === 1; size = { w: b.width, h: b.height }; const q = Math.min(2, devicePixelRatio || 1); fxc.width = b.width * q; fxc.height = b.height * q; if (first) world(true); else set(box); }
  const fullW = () => Math.max(1600, Math.min(1900, 800 * size.w / size.h));
  function set(b) {
    const w = lim(b.w, 260, Math.max(1700, fullW())), h = w * size.h / size.w;
    box = { w, x: w > 1600 ? (1600 - w) / 2 : lim(b.x, 0, 1600 - w), y: h > 800 ? (815 - h) / 2 : lim(b.y, 12, 812 - h) };
    svg.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${h}`); svg.style.setProperty('--u', unit()); labels();
  }
  function fly(b, fast) { cancelAnimationFrame(anim); if (fast || document.hidden) return set(b); const a = { ...box }, t0 = performance.now(); const go = t => { const k = lim((t - t0) / 420), e = ease(k); set({ x: mix(a.x, b.x, e), y: mix(a.y, b.y, e), w: mix(a.w, b.w, e) }); if (k < 1) anim = requestAnimationFrame(go); }; anim = requestAnimationFrame(go); }
  const zoom = (k, fx0 = .5, fy0 = .5) => { const w = lim(box.w * k, 260, fullW()), h0 = H(), h = w * size.h / size.w; cancelAnimationFrame(anim); set({ w, x: box.x + fx0 * (box.w - w), y: box.y + fy0 * (h0 - h) }); };
  const wide = () => size.w > 560;
  const world = fast => { const w = !wide() ? Math.min(1600, 800 * size.w / size.h * 1.5) : fullW(); fly({ w, x: (1600 - w) / 2, y: 0 }, fast); };
  function focus(ids, fast) { // prikaži sve navedene teritorije
    if (!ids.length) return world(fast);
    const xs = ids.map(i => R[i].x), ys = ids.map(i => R[i].y), pad = 120, x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
    const w = lim(Math.max(x1 - x0, (y1 - y0) * size.w / size.h), 420, fullW()), h = w * size.h / size.w; fly({ w, x: (x0 + x1 - w) / 2, y: (y0 + y1 - h) / 2 }, fast);
  }
  // ---------- napadi preko karte ----------
  const px = p => [(p.x - box.x) / unit(), (p.y - box.y) / unit()];
  function attack(from, to, unit, col, opt = {}) { const t = R[to], f = from ? R[from] : { x: t.x - 120, y: t.y - 90 }; sprites.push({ f, t, unit, col, n: { pjesadija: 4, tenk: 3, dron: 5, avion: 2, raketa: 1 }[unit], t0: performance.now(), dur: opt.dur || 1400, win: opt.win, quiet: opt.quiet }); if (!fxOn) { fxOn = true; last = performance.now(); requestAnimationFrame(draw); } if (!opt.quiet) Zvuk.play(unit, .6); }
  function draw(now) {
    const dt = Math.min(.05, (now - last) / 1000), q = fxc.width / size.w; last = now;
    fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fxc.width, fxc.height); fx.setTransform(q, 0, 0, q, 0, 0);
    const z = lim(1 / unit() * .32, .2, .5); P.step(dt); P.draw(fx);
    for (const s of sprites) {
      const [ax, ay] = px(s.f), [bx, by] = px(s.t), air = ['dron', 'avion', 'raketa'].includes(s.unit), D = Math.hypot(bx - ax, by - ay), up = air ? Math.min(150, D * (s.unit === 'raketa' ? .5 : .24)) : 0, dir = bx < ax ? -1 : 1, k0 = (now - s.t0) / s.dur;
      const at = k => [mix(ax, bx, k), mix(ay, by, k) - Math.sin(k * Math.PI) * up];
      for (let i = 0; i < s.n; i++) {
        const k = k0 * 1.15 - i * .05; if (k < 0 || k >= 1) continue;
        const e = s.unit === 'raketa' ? k * k * .6 + k * .4 : k, [x, y] = at(e), [x2, y2] = at(Math.min(1, e + .02)), side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 15 * z * 2.4;
        fx.save(); fx.translate(x, y + (air ? side * .6 : side * .4)); const a = Math.atan2(y2 - y, (x2 - x) * dir); fx.scale(dir * z, z); if (air) fx.rotate(s.unit === 'dron' ? .1 : a); if (s.unit === 'pjesadija') fx.scale(.85, .85);
        JEDINICE[s.unit](fx, now / 1000 + i, s.col, { run: 1, dark: '#1c2a30' }); fx.restore();
        if (s.unit === 'raketa' || s.unit === 'avion') P.add({ k: 'white', x, y: y + (air ? side * .6 : 0), life: .6, r: 3, grow: 9, a: .5 });
      }
      if (k0 >= 1 && !s.hit) { s.hit = 1; P.boom(bx, by, s.win === false ? .16 : .3, s.col); if (!s.quiet) Zvuk.play(s.win === false ? 'odbijeno' : 'eksplozija', .55); if (s.win === false) P.add({ k: 'ring', x: bx, y: by, life: .5, r: 10, grow: 130 }); }
    }
    P.draw(fx, 1); sprites = sprites.filter(s => now - s.t0 < s.dur * 1.25);
    if (sprites.length || P.l.length) requestAnimationFrame(draw); else { fxOn = false; fx.clearRect(0, 0, size.w, size.h); }
  }
  return { init, attack, focus, world, zoom, unit, get R() { return R; }, set tap(f) { onTap = f; }, set labels(f) { labels = f; }, clear() { sprites = []; }, wide };
})();
