'use strict';
// Crteži jedinica i filmske scene na platnu. Ljudi su samo siluete pod šljemom, bez lica.
const TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k), lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const seg = (p, a, b) => lim((p - a) / (b - a));
function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
const shade = (h, k) => 'rgb(' + rgb(h).map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join() + ')';
const alpha = (h, a) => `rgba(${rgb(h).join()},${a})`;
const poly = (c, pts, fill) => { c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); };

// Svaka jedinica gleda udesno, oko 200 jedinica duga. Tenk i vojnik stoje na y = 0.
const JEDINICE = {
  tenk(c, t, col, o = {}) {
    const g = c.createLinearGradient(0, -90, 0, 0); g.addColorStop(0, '#6d7b74'); g.addColorStop(.5, '#39443f'); g.addColorStop(1, '#161c1b');
    c.fillStyle = '#0d1212'; c.beginPath(); c.roundRect(-98, -32, 196, 32, 16); c.fill();
    for (let i = 0; i < 6; i++) { c.save(); c.translate(-78 + i * 31, -15); c.fillStyle = '#4a5651'; c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill(); c.rotate(t * 7); c.strokeStyle = '#141a19'; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, 0); c.lineTo(10, 0); c.moveTo(0, -10); c.lineTo(0, 10); c.stroke(); c.restore(); }
    c.strokeStyle = '#69766f'; c.lineWidth = 3; c.setLineDash([6, 5]); c.lineDashOffset = t * 84; c.beginPath(); c.roundRect(-98, -32, 196, 32, 16); c.stroke(); c.setLineDash([]);
    poly(c, [-96, -32, -104, -50, -76, -60, 78, -60, 106, -42, 96, -30], g);
    const r = (o.recoil || 0) * 18; c.fillStyle = '#2c3532'; c.fillRect(36 - r, -84, 104, 8); c.fillStyle = '#1b2220'; c.fillRect(128 - r, -87, 18, 14); c.fillStyle = '#7c8a83'; c.fillRect(36 - r, -84, 92, 2);
    poly(c, [-56, -60, -48, -88, 14, -95, 44, -80, 48, -60], g); poly(c, [-34, -66, -30, -84, -8, -86, -12, -66], col);
    c.fillStyle = '#414d48'; c.fillRect(-20, -103, 22, 9); c.strokeStyle = '#56625d'; c.lineWidth = 2; c.beginPath(); c.moveTo(-46, -86); c.lineTo(-58, -128); c.stroke();
    c.strokeStyle = 'rgba(255,235,200,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-48, -88); c.lineTo(14, -95); c.lineTo(44, -80); c.moveTo(-76, -60); c.lineTo(78, -60); c.lineTo(106, -42); c.stroke();
  },
  avion(c, t, col, o = {}) {
    if (!o.cold) { c.save(); c.globalCompositeOperation = 'lighter'; const L = 70 + Math.sin(t * 60) * 14, f = c.createLinearGradient(-100, 0, -100 - L, 0); f.addColorStop(0, 'rgba(255,240,200,1)'); f.addColorStop(.3, 'rgba(255,150,50,.8)'); f.addColorStop(1, 'rgba(255,70,20,0)'); poly(c, [-98, -7, -100 - L, 1, -98, 9], f); c.restore(); }
    const g = c.createLinearGradient(0, -30, 0, 26); g.addColorStop(0, '#aab9c4'); g.addColorStop(.5, '#5b6a76'); g.addColorStop(1, '#232c34');
    poly(c, [-64, -4, -112, -16, -122, -14, -96, 2], '#3a4650');
    c.fillStyle = g; c.beginPath(); c.moveTo(118, 3); c.bezierCurveTo(92, -7, 70, -11, 56, -13); c.bezierCurveTo(44, -27, 20, -27, 6, -15); c.lineTo(-62, -14); c.lineTo(-88, -52); c.lineTo(-106, -52); c.lineTo(-96, -10); c.lineTo(-102, 1); c.lineTo(-96, 10); c.lineTo(-30, 13); c.bezierCurveTo(40, 14, 86, 10, 118, 3); c.fill();
    c.fillStyle = '#132530'; c.beginPath(); c.moveTo(54, -13); c.bezierCurveTo(44, -25, 22, -25, 10, -15); c.closePath(); c.fill(); c.strokeStyle = 'rgba(180,230,255,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(48, -17); c.quadraticCurveTo(36, -25, 22, -22); c.stroke();
    poly(c, [26, 4, -58, 34, -80, 34, -42, 2], '#2c3740'); poly(c, [-56, 33, -80, 34, -76, 29, -50, 29], col); poly(c, [-90, -48, -104, -48, -101, -34, -81, -34], col);
    c.fillStyle = '#d8dfe4'; c.fillRect(-52, 31, 46, 5);
  },
  dron(c, t, col) {
    c.strokeStyle = '#2a343b'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-62, -14); c.lineTo(0, 0); c.lineTo(62, -14); c.moveTo(-38, 10); c.lineTo(0, 0); c.lineTo(38, 10); c.stroke();
    for (const [x, y, s] of [[-62, -16, 1], [62, -16, 1], [-38, 7, 1.15], [38, 7, 1.15]]) { c.fillStyle = '#39454d'; c.fillRect(x - 4, y - 7, 8, 12); c.fillStyle = 'rgba(210,230,240,.28)'; c.beginPath(); c.ellipse(x, y - 8, 34 * s, 5 * s, 0, 0, TAU); c.fill(); const a = t * 40 + x; c.strokeStyle = 'rgba(235,245,250,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - Math.cos(a) * 32 * s, y - 8 - Math.sin(a) * 3); c.lineTo(x + Math.cos(a) * 32 * s, y - 8 + Math.sin(a) * 3); c.stroke(); }
    const g = c.createLinearGradient(0, -16, 0, 16); g.addColorStop(0, '#8b9aa4'); g.addColorStop(1, '#1e272d'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 34, 13, 0, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(-4, -6, 18, 4, 0, 0, TAU); c.fill();
    c.fillStyle = '#10171b'; c.beginPath(); c.arc(18, 12, 8, 0, TAU); c.fill(); c.fillStyle = '#ff5a3c'; c.beginPath(); c.arc(21, 12, 3, 0, TAU); c.fill();
    if (Math.sin(t * 9) > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const r = c.createRadialGradient(-30, 2, 0, -30, 2, 26); r.addColorStop(0, 'rgba(255,90,60,.9)'); r.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = r; c.fillRect(-58, -26, 56, 56); c.restore(); }
  },
  raketa(c, t, col, o = {}) {
    if (!o.cold) { c.save(); c.globalCompositeOperation = 'lighter'; const L = 120 + Math.sin(t * 70) * 24; for (const [w, k, s] of [[17, 1, 'rgba(255,110,30,'], [9, .6, 'rgba(255,240,190,']]) { const f = c.createLinearGradient(-90, 0, -90 - L * k, 0); f.addColorStop(0, s + '1)'); f.addColorStop(1, s + '0)'); c.fillStyle = f; c.beginPath(); c.moveTo(-88, -w * .7); c.quadraticCurveTo(-120, -w * 1.4, -90 - L * k, 0); c.quadraticCurveTo(-120, w * 1.4, -88, w * .7); c.fill(); } c.restore(); }
    poly(c, [-52, -14, -92, -38, -98, -38, -88, -12], '#3c474e'); poly(c, [-52, 14, -92, 38, -98, 38, -88, 12], '#20282d');
    const g = c.createLinearGradient(0, -16, 0, 16); g.addColorStop(0, '#f1f5f7'); g.addColorStop(.45, '#a9b5bc'); g.addColorStop(1, '#46525a'); c.fillStyle = g;
    c.beginPath(); c.moveTo(-90, -15); c.lineTo(48, -15); c.quadraticCurveTo(88, -11, 106, 0); c.quadraticCurveTo(88, 11, 48, 15); c.lineTo(-90, 15); c.closePath(); c.fill();
    c.fillStyle = col; c.fillRect(24, -15, 20, 30); c.fillRect(-66, -15, 8, 30); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(24, 4, 20, 11); c.fillStyle = '#2a343a'; c.fillRect(-94, -12, 8, 24);
  },
  pjesadija(c, t, col, o = {}) { // jedan vojnik, visok oko 100
    const run = o.run ? 1 : 0, ph = t * (run ? 11 : 6.2), dark = o.dark || '#1a2124', A = run ? .95 : .55, bob = Math.abs(Math.sin(ph)) * (run ? 5 : 2.5);
    c.save(); c.translate(0, -bob); c.rotate(run ? .16 : .03); c.lineCap = 'round'; c.lineJoin = 'round';
    const leg = (s, d) => { const a = Math.sin(ph + s) * A, k = Math.max(0, Math.cos(ph + s)) * (run ? 1.3 : .8), kx = Math.sin(a) * 25, ky = -48 + Math.cos(a) * 25; c.strokeStyle = d; c.lineWidth = 11; c.beginPath(); c.moveTo(0, -48); c.lineTo(kx, ky); const fx = kx + Math.sin(a - k) * 24, fy = ky + Math.cos(a - k) * 24; c.lineTo(fx, fy); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 9, fy - 1); c.stroke(); };
    leg(Math.PI, shade('#1a2124', -.35)); leg(0, dark);
    c.fillStyle = '#242d2c'; c.beginPath(); c.roundRect(-24, -86, 16, 32, 5); c.fill();
    c.strokeStyle = dark; c.lineWidth = 21; c.beginPath(); c.moveTo(0, -54); c.lineTo(3, -76); c.stroke();
    c.strokeStyle = '#0c1011'; c.lineWidth = 5; c.beginPath(); c.moveTo(-8, -58); c.lineTo(44, -73); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(-10, -57); c.lineTo(8, -63); c.stroke();
    c.strokeStyle = dark; c.lineWidth = 8; c.beginPath(); c.moveTo(4, -80); c.lineTo(14, -62); c.lineTo(28, -69); c.stroke();
    c.fillStyle = dark; c.beginPath(); c.ellipse(5, -95, 8, 9, 0, 0, TAU); c.fill(); c.fillStyle = '#3c4845'; c.beginPath(); c.moveTo(-8, -94); c.quadraticCurveTo(-8, -111, 6, -111); c.quadraticCurveTo(19, -110, 19, -96); c.closePath(); c.fill();
    c.fillStyle = col; c.fillRect(-4, -84, 9, 6); c.strokeStyle = 'rgba(255,225,180,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -102); c.quadraticCurveTo(0, -111, 8, -111); c.stroke(); c.restore();
  },
};
const ikone = {};
function ikona(unit, col = '#FFC93C') { // mala slika jedinice iz istog crteža
  const k = unit + col; if (ikone[k]) return ikone[k];
  const cv = document.createElement('canvas'); cv.width = 168; cv.height = 96; const c = cv.getContext('2d');
  if (unit === 'pjesadija') { c.translate(84, 92); c.scale(.8, .8); for (const x of [-52, 0, 52]) { c.save(); c.translate(x, 0); JEDINICE.pjesadija(c, .25 + x / 90, col, { dark: '#55656a' }); c.restore(); } }
  else if (unit === 'tenk') { c.translate(74, 88); c.scale(.64, .64); JEDINICE.tenk(c, 0, col); }
  else if (unit === 'raketa') { c.translate(88, 46); c.rotate(-.42); c.scale(.66, .66); JEDINICE.raketa(c, 0, col); }
  else if (unit === 'avion') { c.translate(92, 54); c.rotate(-.18); c.scale(.66, .66); JEDINICE.avion(c, 0, col); }
  else { c.translate(84, 50); c.scale(.85, .85); JEDINICE.dron(c, 1, col); }
  return ikone[k] = cv.toDataURL();
}
const sprite = (r, stops) => { const cv = document.createElement('canvas'); cv.width = cv.height = r * 2; const c = cv.getContext('2d'), g = c.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([o, s]) => g.addColorStop(o, s)); c.fillStyle = g; c.fillRect(0, 0, r * 2, r * 2); return cv; };
const SPR = { fire: sprite(64, [[0, 'rgba(255,250,220,1)'], [.25, 'rgba(255,190,80,.9)'], [.6, 'rgba(255,90,20,.35)'], [1, 'rgba(200,30,0,0)']]), smoke: sprite(64, [[0, 'rgba(62,58,60,.75)'], [.5, 'rgba(48,46,50,.42)'], [1, 'rgba(40,40,46,0)']]), dust: sprite(64, [[0, 'rgba(214,178,138,.5)'], [.6, 'rgba(190,150,115,.2)'], [1, 'rgba(180,140,110,0)']]), white: sprite(64, [[0, 'rgba(255,255,255,.85)'], [.5, 'rgba(240,240,250,.35)'], [1, 'rgba(230,235,250,0)']]), glow: sprite(128, [[0, 'rgba(255,255,255,1)'], [.3, 'rgba(255,230,180,.5)'], [1, 'rgba(255,180,90,0)']]) };

class Cestice {
  constructor(max = 520) { this.max = max; this.l = []; }
  add(o) { if (this.l.length < this.max) this.l.push({ vx: 0, vy: 0, g: 0, grow: 0, drag: 0, a: 1, rot: 0, vr: 0, t: 0, ...o }); }
  boom(x, y, s = 1, col) {
    const R = Math.random;
    for (let i = 0; i < 18; i++) { const a = R() * TAU, v = R() * 260 * s; this.add({ k: 'fire', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * s, drag: 2.4, life: .5 + R() * .7, r: (40 + R() * 70) * s, grow: 60 * s }); }
    for (let i = 0; i < 20; i++) { const a = R() * TAU, v = R() * 170 * s; this.add({ k: 'smoke', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90 * s, drag: 1.3, life: 1.1 + R() * 1.3, r: (40 + R() * 60) * s, grow: 46 * s, wait: .12, a: .85 }); }
    for (let i = 0; i < 34; i++) { const a = -Math.PI * R(), v = (220 + R() * 680) * s; this.add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 900 * s, life: .5 + R() * 1.1, r: 2.6 * s, col: R() < .3 && col ? col : '#ffd28a' }); }
    for (let i = 0; i < 12; i++) { const a = -Math.PI * (.1 + R() * .8), v = (180 + R() * 460) * s; this.add({ k: 'rock', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 800 * s, life: 1.2 + R(), r: (5 + R() * 11) * s, vr: R() * 12 - 6 }); }
    this.add({ k: 'ring', x, y, life: .6, r: 20 * s, grow: 900 * s });
  }
  step(dt) { for (const p of this.l) { if (p.wait > 0) { p.wait -= dt; continue; } p.t += dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt; p.rot += p.vr * dt; } this.l = this.l.filter(p => p.t < p.life); }
  draw(c, add) { // dim i prašina idu prvo, svjetlo preko njih
    c.save(); if (add) c.globalCompositeOperation = 'lighter';
    for (const p of this.l) {
      if (p.wait > 0) continue; const k = p.t / p.life, lit = p.k === 'fire' || p.k === 'spark' || p.k === 'ring'; if (lit !== !!add) continue;
      if (SPR[p.k]) { c.globalAlpha = (p.k === 'fire' ? 1 - k : Math.sin(Math.PI * Math.min(1, k * .9 + .1))) * p.a; c.drawImage(SPR[p.k], p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
      else if (p.k === 'spark') { c.globalAlpha = 1 - k; c.strokeStyle = p.col; c.lineWidth = p.r; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); c.stroke(); }
      else if (p.k === 'ring') { c.globalAlpha = (1 - k) * .6; c.strokeStyle = '#ffe3b0'; c.lineWidth = Math.max(1, 14 * (1 - k)); c.beginPath(); c.ellipse(p.x, p.y, p.r, p.r * .42, 0, 0, TAU); c.stroke(); }
      else if (p.k === 'rock') { c.globalAlpha = 1; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); poly(c, [-p.r, -p.r * .5, p.r * .6, -p.r * .8, p.r, p.r * .4, -p.r * .3, p.r], '#191a1e'); c.restore(); }
    }
    c.restore();
  }
}

const NEBA = [ // gornja, srednja, donja boja, sunce, daljina, blizina
  ['#1c2350', '#a8476a', '#ffb36b', '#ffe2a8', '#6d3b5e', '#1d1526'], ['#0f2a44', '#2f7f93', '#ffd79a', '#fff3cf', '#2d5b6b', '#0c1c24'], ['#170f2b', '#6b2b52', '#ff7b4a', '#ffc98a', '#4b2140', '#140c1c'], ['#0a1430', '#254a86', '#b9c9ef', '#f2f6ff', '#2a4270', '#0a1122'],
];
class Film {
  /** o: { unit, col, col2, motif, title, sub, label, seed, dur, finale }; from: sekunde koje su već prošle */
  constructor(cv, o, from = 0, done) {
    Object.assign(this, { cv, c: cv.getContext('2d'), o, t: from, done, P: new Cestice(), shot: -1, flash: 0, shake: 0, q: Math.min(1.5, devicePixelRatio || 1), slow: 0 });
    let s = [...o.seed].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
    this.rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    this.sky = NEBA[Math.floor(this.rnd() * NEBA.length)];
    this.hills = [0, 1, 2].map(i => { const ph = [0, 1, 2, 3].map(() => this.rnd() * 9); return x => (Math.sin(x * .0031 * (i + 1) + ph[0]) * 46 + Math.sin(x * .0083 + ph[1]) * 26 + Math.abs(Math.sin(x * .0057 * (i + 1) + ph[2])) * 70 + Math.sin(x * .031 + ph[3]) * 7) * (1.25 - i * .3); });
    this.clouds = Array.from({ length: 11 }, () => ({ x: this.rnd() * 2400, y: this.rnd() * 320 + 60, r: 90 + this.rnd() * 170, v: 8 + this.rnd() * 26 }));
    this.stars = Array.from({ length: 90 }, () => [this.rnd() * 1600, this.rnd() * 420, this.rnd() * 1.8 + .4]);
    this.flag = this.makeFlag(o.col, o.motif); this.flag2 = this.makeFlag(o.col2, o.motif2);
    this.last = performance.now(); this.run = true; this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  makeFlag(col, motif) { const f = document.createElement('canvas'); f.width = 720; f.height = 450; const c = f.getContext('2d'); c.scale(3, 3); c.fillStyle = col; c.fillRect(0, 0, 240, 150); if (motif) { c.fillStyle = 'rgba(12,16,24,.78)'; c.translate(62, 17); c.scale(2.9, 2.9); c.fill(new Path2D(motif), 'evenodd'); } return f; }
  stop() { this.run = false; }
  loop(now) {
    if (!this.run) return;
    let dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    if (dt > .03 && ++this.slow > 20 && this.q > .6) { this.q *= .8; this.slow = 0; } // slabiji uređaj: manja rezolucija
    this.t += dt; const p = this.t / this.o.dur;
    if (p >= 1) { this.run = false; this.done && this.done(); return; }
    const w = Math.round(this.cv.clientWidth * this.q), h = Math.round(this.cv.clientHeight * this.q);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    const c = this.c, s = Math.min(Math.max(w / 1600, h / 900), w / 900); this.vis = Math.min(1600, w / s);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#05070b'; c.fillRect(0, 0, w, h);
    const CUT = [0, .36, .6, 1], i = p < CUT[1] ? 0 : p < CUT[2] ? 1 : 2, k = seg(p, CUT[i], CUT[i + 1]);
    if (i !== this.shot) { this.shot = i; this.P.l = []; this.ev = {}; if (i) this.flash = Math.max(this.flash, .5); if (i === 0) Zvuk.play(this.o.unit, .8); }
    this.flash = Math.max(0, this.flash - dt * 1.9); this.shake = Math.max(0, this.shake - dt * 1.1);
    const sh = this.shake * this.shake * 34;
    c.save(); c.translate(w / 2, h / 2); c.scale(s, s); c.beginPath(); c.rect(-800, -450, 1600, 900); c.clip();
    c.translate((Math.random() - .5) * sh, (Math.random() - .5) * sh); c.scale(1.03 + k * .05, 1.03 + k * .05); c.translate(-800, -450);
    const slow = i === 1 ? mix(1, .45, k) : 1; this.P.step(dt * slow);
    [this.hero, this.strike, this.fall][i].call(this, c, k, dt);
    c.restore();
    // vinjeta, filmske trake i zrno
    const fh = Math.min(h, 900 * s), y0 = (h - fh) / 2, bar = fh * .085;
    const v = c.createRadialGradient(w / 2, h / 2, fh * .35, w / 2, h / 2, Math.max(w, fh) * .68); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(3,4,10,.72)'); c.fillStyle = v; c.fillRect(0, y0, w, fh);
    if (this.flash > 0) { c.fillStyle = `rgba(255,246,226,${Math.min(1, this.flash)})`; c.fillRect(0, y0, w, fh); }
    c.fillStyle = '#05070b'; c.fillRect(0, y0 - 1, w, bar); c.fillRect(0, y0 + fh - bar, w, bar + 1);
    if (this.o.onFrame) this.o.onFrame(i, k, p);
    requestAnimationFrame(this.loop);
  }
  once(n, f) { if (!this.ev[n]) { this.ev[n] = 1; f(); } }
  back(c, scroll, o = {}) {
    const S = this.sky, g = c.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, S[0]); g.addColorStop(.58, S[1]); g.addColorStop(1, S[2]); c.fillStyle = g; c.fillRect(-100, -100, 1800, 1100);
    c.fillStyle = '#fff'; for (const [x, y, r] of this.stars) { c.globalAlpha = Math.max(0, .8 - y / 380); c.fillRect(x, y, r, r); } c.globalAlpha = 1;
    const sx = o.sx || 1050, sy = o.sy || 560, r = o.sr || 105; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .9; c.drawImage(SPR.glow, sx - r * 5, sy - r * 5, r * 10, r * 10); c.restore(); c.fillStyle = S[3]; c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.fill();
    c.save(); for (const q of this.clouds) { const x = ((q.x - this.t * q.v - scroll * .06) % 2400 + 2400) % 2400 - 400; c.globalAlpha = .3; for (let j = 0; j < 4; j++) c.drawImage(SPR.white, x + j * q.r * .7 - q.r, q.y - q.r * .28 + (j % 2) * 14, q.r * 2, q.r * .75); } c.restore();
    if (o.noHills) return;
    [[S[4], 560, .12, .55], [S[4], 620, .25, .85], [S[5], 690, .5, 1]].forEach(([col, y, v, a], i) => { c.fillStyle = col; c.globalAlpha = a; c.beginPath(); c.moveTo(-100, 1000); for (let x = -100; x <= 1700; x += 14) c.lineTo(x, y - this.hills[i](x + scroll * v)); c.lineTo(1700, 1000); c.fill(); if (i < 2) { const m = c.createLinearGradient(0, y - 120, 0, y + 110); m.addColorStop(0, 'rgba(255,200,160,0)'); m.addColorStop(1, alpha('#ffb98a', .28)); c.fillStyle = m; c.globalAlpha = 1; c.fillRect(-100, y - 120, 1800, 230); } });
    c.globalAlpha = 1;
  }
  ground(c, y, scroll) { const g = c.createLinearGradient(0, y, 0, 950); g.addColorStop(0, '#3a2a2c'); g.addColorStop(.12, '#1d1519'); g.addColorStop(1, '#07060a'); c.fillStyle = g; c.fillRect(-100, y, 1800, 1000 - y); c.fillStyle = 'rgba(255,190,130,.22)'; c.fillRect(-100, y, 1800, 3); c.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 30; i++) { const x = ((i * 137 - scroll) % 2000 + 2000) % 2000 - 200; c.fillRect(x, y + 14 + i * 37 % 150, 40 + i * 13 % 60, 4); } }
  grass(c, scroll) { c.fillStyle = '#040508'; for (let i = 0; i < 46; i++) { const x = ((i * 97 - scroll * 2.1) % 2000 + 2000) % 2000 - 200, h = 50 + i * 31 % 90; c.beginPath(); c.moveTo(x - 9, 920); c.quadraticCurveTo(x - 4, 920 - h * .6, x - 26 + i % 5 * 9, 900 - h); c.quadraticCurveTo(x + 4, 920 - h * .5, x + 10, 920); c.fill(); } }
  unit(c, u, x, y, s, rot = 0, o) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); JEDINICE[u](c, this.t, this.o.col, o); c.restore(); }
  wave(c, f, x, y, w, h, k = 1) { const n = 160; for (let i = 0; i < n; i++) { const q = i / n, d = Math.sin(q * 7 - this.t * 6) * 11 * q * k, l = Math.cos(q * 7 - this.t * 6) * q; c.drawImage(f, q * f.width, 0, f.width / n, f.height, x + q * w, y + d, w / n + .7, h); c.fillStyle = l > 0 ? `rgba(0,0,0,${l * .3})` : `rgba(255,255,255,${-l * .25})`; c.fillRect(x + q * w, y + d, w / n + .2, h); } }

  hero(c, k, dt) {
    const u = this.o.unit, R = Math.random, t = this.t;
    if (u === 'tenk') {
      const sc = t * 260; this.back(c, sc, { sx: 1120, sy: 600, sr: 130 }); this.ground(c, 700, sc);
      for (const [x, y, s, d] of [[1210, 716, .8, 0], [420, 728, 1, .5], [mix(700, 860, k), 790, 2.05, 1]]) { const b = Math.sin(t * 13 + d * 4) * 2 * s; if (R() < dt * 26) this.P.add({ k: 'dust', x: x - 95 * s, y: y - 12 * s, vx: -190 * s - R() * 90, vy: -20 - R() * 50, life: 1.5, r: 24 * s, grow: 74 * s, drag: .5 }); this.unit(c, u, x, y + b, s, Math.sin(t * 7 + d) * .008); }
      this.P.draw(c); this.P.draw(c, 1); this.grass(c, sc);
    } else if (u === 'avion') {
      const sc = t * 900; this.back(c, sc, { sx: 1000, sy: 380, sr: 90, noHills: 1 });
      const sea = (y, v, a, n, r) => { c.globalAlpha = a; for (let i = 0; i < n; i++) { const x = ((i * 173 - sc * v) % 2200 + 2200) % 2200 - 300; c.drawImage(SPR.white, x - r, y - r * .4 + Math.sin(i * 2.3) * 24, r * 2.4, r * .95); } c.globalAlpha = 1; };
      sea(640, .25, .7, 18, 170);
      for (const [x, y, s, d] of [[mix(470, 640, k), 300, .85, 1], [mix(360, 560, k), 560, 1.05, 2], [mix(620, 900, k), 440, 1.9, 0]]) { const yy = y + Math.sin(t * 2 + d * 2) * 13; if (R() < dt * 40) this.P.add({ k: 'white', x: x - 110 * s, y: yy + 2, vx: -560, life: 1.1, r: 9 * s, grow: 26, a: .5 }); this.unit(c, u, x, yy, s, Math.sin(t * 1.4 + d) * .05 - .05); }
      this.P.draw(c); sea(790, .8, .85, 16, 240); sea(900, 1.5, .9, 14, 300);
    } else if (u === 'dron') {
      const sc = t * 160; this.back(c, sc, { sx: 820, sy: 520, sr: 120 }); this.ground(c, 780, sc);
      for (let i = 0; i < 17; i++) { const z = .28 + (i * 37 % 17) / 17 * 1.15, x = ((i * 241 + t * 150 * z + k * 160) % 1900) - 150, y = 150 + i * 89 % 420 + Math.sin(t * 2.4 + i) * 16; this.unit(c, u, x, y, z, .1 + Math.sin(t * 3 + i) * .04); }
      this.unit(c, u, mix(640, 860, ease(k)), 430 + Math.sin(t * 2.5) * 14, 2.5, .09); this.grass(c, sc);
    } else if (u === 'raketa') {
      const up = ease(lim((k - .24) / .76)), cam = up * 900, y = 690 - up * 1150 + cam * .86;
      c.save(); c.translate(0, cam * .5); this.back(c, 0, { sx: 420, sy: 590, sr: 95 }); c.translate(0, cam * .4); this.ground(c, 740, 0);
      poly(c, [700, 742, 716, 700, 884, 700, 900, 742], '#12161a'); c.strokeStyle = '#1b2228'; c.lineWidth = 12; c.beginPath(); c.moveTo(908, 742); c.lineTo(880, 400); c.moveTo(940, 742); c.lineTo(880, 400); c.stroke(); c.restore();
      if (k > .14) { this.once('pali', () => { this.shake = 1; }); this.shake = Math.max(this.shake, .5 * (1 - up)); for (let i = 0; i < 3; i++) this.P.add({ k: R() < .35 ? 'fire' : 'dust', x: 800 + (R() - .5) * 26, y: y + 190 + R() * 40, vx: (R() - .5) * (k < .4 ? 640 : 120), vy: 150 + R() * 190, life: .7 + R() * 1.5, r: 26, grow: 105, drag: 1.2 }); }
      this.P.draw(c); this.P.draw(c, 1); this.unit(c, u, 800 + (k > .14 ? (R() - .5) * 3 : 0), y, 1.9, -Math.PI / 2, { cold: k < .14 });
    } else {
      const sc = t * 70; this.back(c, sc, { sx: 800, sy: 540, sr: 230 }); this.ground(c, 745, sc);
      for (let i = 0; i < 9; i++) this.unit(c, u, 120 + i * 165 + k * 70, 752, 1.35, 0, { dark: '#150f16' });
      c.strokeStyle = '#0e0b12'; c.lineWidth = 8; c.beginPath(); c.moveTo(800 + k * 90, 800); c.lineTo(800 + k * 90, 330); c.stroke(); this.wave(c, this.flag, 804 + k * 90, 334, 210, 130);
      if (R() < dt * 20) this.P.add({ k: 'dust', x: R() * 1600, y: 770, vx: -40, vy: -14, life: 2, r: 50, grow: 42 });
      for (let i = 0; i < 5; i++) { c.save(); c.translate(i * 7, 0); this.unit(c, u, 90 + i * 330 + k * 130, 850, 2.5, 0, { dark: '#07070b' }); c.restore(); } this.P.draw(c);
    }
  }
  fort(c, x, y, s, k, flag) { // k: 0 čitava, 1 srušena
    c.save(); c.translate(x, y); c.scale(s, s);
    const block = (bx, w, h, drop, tilt) => { const hh = h * (1 - k * drop); c.save(); c.translate(bx, 0); c.rotate(tilt * k); const g = c.createLinearGradient(0, -hh, 0, 0); g.addColorStop(0, '#4c4350'); g.addColorStop(.25, '#2c2733'); g.addColorStop(1, '#131118'); c.fillStyle = g; c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -hh); const n = Math.max(3, Math.round(w / 15)); for (let i = 0; i < n; i++) { const q = -w / 2 + i * w / n, j = k > .02 ? Math.sin(i * 7.7 + bx) * 22 * k : 0; c.lineTo(q, -hh - (i % 2 ? 0 : 11) + j); c.lineTo(q + w / n, -hh - (i % 2 ? 0 : 11) + j); } c.lineTo(w / 2, 0); c.fill(); c.fillStyle = 'rgba(255,205,150,.3)'; c.fillRect(-w / 2, -hh, 3, hh); if (k < .3) { c.fillStyle = '#ffcf7a'; for (let j = 0; j < 3; j++) for (let yy = 34; yy < hh - 16; yy += 42) c.fillRect(-w / 4 + j * w / 4 - 3, -yy, 6, 11); } c.restore(); };
    block(0, 420, 86, .45, 0); block(-130, 78, 168, .62, -.07); block(150, 88, 190, .5, .06); block(8, 128, 250, .68, -.03);
    c.save(); c.translate(230, -60 * (1 - k * .6)); c.rotate(-.5 + k * 1.3); c.fillStyle = '#3d4450'; c.beginPath(); c.arc(0, 0, 36, 0, Math.PI); c.fill(); c.restore(); // radar
    if (flag && k < .1) { c.strokeStyle = '#1a1720'; c.lineWidth = 5; c.beginPath(); c.moveTo(8, -250); c.lineTo(8, -356); c.stroke(); this.wave(c, flag, 10, -354, 86, 54); }
    c.restore();
  }
  strike(c, k, dt) {
    const u = this.o.unit, t = this.t, R = Math.random, fx = 1080, fy = 735;
    this.back(c, 300, { sx: 620, sy: 570, sr: 100 }); this.ground(c, 730, 0); this.fort(c, fx, fy, 1, 0, this.flag2);
    // obrambena vatra
    if (u !== 'pjesadija' && u !== 'tenk') for (let i = 0; i < 5; i++) { const q = (t * 1.9 + i * .21) % 1; c.strokeStyle = `rgba(255,220,130,${1 - q})`; c.lineWidth = 4; c.beginPath(); const a = -2.25 + i * .19 + Math.sin(t * 2) * .1, d = 120 + q * 760; c.moveTo(fx + Math.cos(a) * d, 560 + Math.sin(a) * d); c.lineTo(fx + Math.cos(a) * (d + 42), 560 + Math.sin(a) * (d + 42)); c.stroke(); }
    if (u === 'tenk') {
      [[330, 800, 1.25, .12], [560, 756, .8, .4]].forEach(([x, y, s, at], i) => {
        const fire = lim((k - at) * 5), rec = k > at ? Math.max(0, 1 - fire) : 0; this.unit(c, u, x, y, s, rec * -.02, { recoil: rec });
        if (k > at) this.once('p' + i, () => { Zvuk.play('pucanj', .8); this.shake = .6; for (let j = 0; j < 9; j++) this.P.add({ k: j < 5 ? 'fire' : 'smoke', x: x + 150 * s, y: y - 80 * s, vx: 190 + R() * 250, vy: (R() - .5) * 90, drag: 3, life: .3 + R() * .6, r: 26 * s, grow: 130 }); });
        const q = lim((k - at) / (1 - at)); if (k > at) { const X = mix(x + 150 * s, fx - 60, q), Y = mix(y - 80 * s, 590, q) - Math.sin(q * Math.PI) * 60; c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(SPR.fire, X - 32, Y - 32, 64, 64); c.strokeStyle = 'rgba(255,200,120,.7)'; c.lineWidth = 5; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - 130, Y + 20 * (q - .5)); c.stroke(); c.restore(); }
      });
    } else if (u === 'avion') {
      for (const d of [0, 1]) { const q = lim(k * 1.25 - d * .2), x = mix(200, 1150, q) - d * 90, y = 190 + Math.sin(q * Math.PI) * 150 - d * 70; this.unit(c, u, x, y, 1.35 - d * .3, Math.cos(q * Math.PI) * .3); if (R() < .6) this.P.add({ k: 'white', x: x - 130, y, vx: -60, life: .8, r: 9, grow: 22, a: .4 }); }
      for (const d of [0, 1]) { const q = lim((k - .3 - d * .12) / .58); if (q > 0) { if (d === 0) this.once('b', () => Zvuk.play('raketa', .5)); const x = mix(560, fx - 30 + d * 90, q), y = mix(340, 560, q * q); this.unit(c, 'raketa', x, y, .36, Math.atan2(440 * q, 490)); this.P.add({ k: 'smoke', x: x - 30, y, life: .7, r: 7, grow: 24, a: .7 }); } }
    } else if (u === 'dron') {
      for (let i = 0; i < 12; i++) { const q = lim(k * 1.3 - i * .035), e = q * q, x = mix(40 + i * 83, fx - 190 + i * 34, e), y = mix(120 + i * 97 % 330, 480 + i * 53 % 190, e); this.unit(c, u, x, y + Math.sin(t * 5 + i) * 8, .62 + i % 3 * .16, .1 + e * .5); }
      this.once('z', () => Zvuk.play('dron', .8));
    } else if (u === 'raketa') {
      const q = k * k, x = mix(240, fx - 20, q), y = mix(-40, 500, q); for (let i = 0; i < 2; i++) this.P.add({ k: i ? 'fire' : 'smoke', x: x - 90 - R() * 20, y: y - 60, life: .5 + R() * .6, r: 18, grow: 52, a: .8 });
      this.P.draw(c); this.P.draw(c, 1); this.unit(c, u, x, y, 1.15, .57); this.once('r', () => Zvuk.play('raketa', .8)); return;
    } else {
      for (let i = 0; i < 10; i++) { const s = .95 + i % 3 * .42; this.unit(c, u, 60 + i * 74 + k * 330 * s, 772 + i % 3 * 46, s, 0, { run: 1, dark: '#100c13' }); }
      if (R() < dt * 9) { const x = 480 + R() * 500; this.P.boom(x, 770, .34); Zvuk.play('pucanj', .35); this.shake = Math.max(this.shake, .45); } if (R() < dt * 16) this.P.add({ k: 'dust', x: R() * 1100, y: 790, vx: 30, vy: -20, life: 2, r: 50, grow: 60 });
    }
    this.P.draw(c); this.P.draw(c, 1);
  }
  fall(c, k, dt) {
    const fx = 800, fy = 770, R = Math.random, big = this.o.finale, t = this.t;
    const hit = lim(k / .22), ruin = ease(lim((k - .03) / .2)), rise = ease(lim((k - .36) / .26));
    c.save(); const z = mix(1.16, 1, ease(lim(k * 1.6))); c.translate(800, 560); c.scale(z, z); c.translate(-800, -560);
    this.back(c, 700, { sx: 800, sy: mix(600, 500, ease(k)), sr: 120 });
    if (rise > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(800, 500); for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); c.globalAlpha = rise * .13 * (1 + Math.sin(t + i * 2)); poly(c, [0, 0, 1300, -70, 1300, 70], this.sky[3]); } c.restore(); }
    this.ground(c, 766, 0); this.fort(c, fx, fy, 1.4, ruin, k < .03 ? this.flag2 : null);
    const at = [[0, 800, 520, 1.5], [.05, 610, 640, 1], [.09, 1020, 600, 1.1], [.15, 880, 690, .9]]; if (big) at.push([.2, 700, 560, 1.3], [.25, 960, 520, 1.3]);
    at.forEach(([a, x, y, s], i) => { if (k >= a) this.once('e' + i, () => { this.P.boom(x, y, s, this.o.col); this.flash = Math.max(this.flash, i ? .35 : 1); this.shake = Math.max(this.shake, i ? .7 : 1.15); Zvuk.play('eksplozija', i ? .6 : 1); }); });
    if (hit >= 1 && R() < dt * 7) this.P.add({ k: 'smoke', x: [570, 800, 1010][Math.floor(R() * 3)], y: 690, vx: 34, vy: -90 - R() * 50, life: 2.6, r: 22, grow: 30, a: .5 }); if (k > .2 && R() < dt * 7) this.P.add({ k: 'fire', x: 600 + R() * 420, y: 742, vy: -60, life: .7, r: 24, grow: 12 });
    if (big && rise > .5 && R() < dt * 24) this.P.add({ k: 'spark', x: R() * 1600, y: -10, vx: (R() - .5) * 60, vy: 130 + R() * 120, life: 3.5, r: 6, col: R() < .6 ? this.o.col : '#fff3cf' });
    this.P.draw(c);
    if (rise > 0) { this.once('z', () => Zvuk.play('zastava')); const top = 770 - 590 * rise; c.strokeStyle = '#100e15'; c.lineWidth = 12; c.beginPath(); c.moveTo(690, 770); c.lineTo(690, top); c.stroke(); c.strokeStyle = 'rgba(255,225,180,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(687, 770); c.lineTo(687, top); c.stroke(); this.wave(c, this.flag, 696, top + 6, 330, 206, 1.3); }
    this.P.draw(c, 1); c.restore();
  }
}
