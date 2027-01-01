'use strict';
// Mapa Balkana: pokrajine su Voronoi ćelije oko povijesnih središta, izrezane obalom.
const LON0 = 13.1, LON1 = 30.7, LAT0 = 34.6, LAT1 = 48.1;
const K = 1000 / ((LON1 - LON0) * Math.cos(41.5 * Math.PI / 180));
const W = 1000, H = Math.round((LAT1 - LAT0) * K);
const project = (lon, lat) => [(lon - LON0) * Math.cos(41.5 * Math.PI / 180) * K, (LAT1 - lat) * K];
const unproject = (x, y) => [x / (Math.cos(41.5 * Math.PI / 180) * K) + LON0, LAT1 - y / K];

// id, ime, lon, lat, vrijednost, izlaz na more
const R = [
  ['kranjska', 'Kranjska', 14.6, 45.95, 1, 1], ['hrvatska', 'Hrvatska', 15.9, 45.3, 1, 1],
  ['slavonija', 'Slavonija', 17.8, 45.55, 1, 0], ['dalmacija', 'Dalmacija', 16.1, 43.8, 1, 1],
  ['bosna', 'Bosna', 17.9, 44.45, 2, 0], ['hercegovina', 'Hercegovina', 17.95, 43.3, 1, 1],
  ['srijem', 'Srijem', 19.6, 45.4, 2, 0], ['banat', 'Banat', 21.5, 45.6, 1, 0],
  ['sumadija', 'Šumadija', 20.8, 44.3, 2, 0], ['raska', 'Raška', 20.1, 43.35, 1, 0],
  ['zeta', 'Zeta', 19.15, 42.55, 1, 1], ['kosovo', 'Kosovo', 21.0, 42.6, 1, 0],
  ['arbanija', 'Arbanija', 20.0, 41.1, 1, 1], ['skoplje', 'Skoplje', 21.8, 41.65, 2, 0],
  ['epir', 'Epir', 20.8, 39.6, 1, 1], ['tesalija', 'Tesalija', 22.3, 39.4, 1, 1],
  ['solun', 'Solun', 23.1, 40.75, 2, 1], ['atika', 'Atika', 23.3, 38.35, 2, 1],
  ['moreja', 'Moreja', 22.1, 37.3, 1, 1], ['krit', 'Krit', 24.9, 35.2, 2, 1],
  ['trakija', 'Trakija', 26.3, 41.2, 1, 1], ['carigrad', 'Carigrad', 28.4, 41.25, 3, 1],
  ['sofija', 'Sofija', 23.4, 42.6, 1, 0], ['rumelija', 'Rumelija', 25.1, 42.0, 1, 0],
  ['trnovo', 'Trnovo', 25.4, 43.2, 2, 0], ['vidin', 'Vidin', 23.0, 43.7, 1, 0],
  ['dobrudza', 'Dobrudža', 27.9, 43.7, 1, 1], ['vlaska', 'Vlaška', 26.1, 44.7, 2, 0],
  ['oltenija', 'Oltenija', 23.8, 44.7, 1, 0], ['erdelj', 'Erdelj', 24.0, 46.6, 2, 0],
  ['moldavija', 'Moldavija', 27.4, 46.6, 1, 0], ['bitinija', 'Bitinija', 29.4, 40.2, 2, 1],
  ['jonija', 'Jonija', 27.9, 38.9, 2, 1], ['likija', 'Likija', 29.4, 37.5, 1, 1],
];
const SEA = [['krit', 'moreja'], ['krit', 'likija'], ['carigrad', 'bitinija'], ['atika', 'jonija'], ['trakija', 'bitinija'], ['atika', 'moreja']];

const MAIN = [13.75,45.65,13.5,45.5,13.58,45.23,13.82,44.87,13.95,44.8,14.2,45.15,14.3,45.33,14.55,45.3,14.9,45,14.9,44.6,15.22,44.12,15.9,43.73,15.97,43.5,16.44,43.5,17.02,43.29,17.43,43.02,17.1,42.97,17.7,42.85,18.1,42.63,18.53,42.45,18.85,42.28,19.2,41.92,19.57,41.75,19.45,41.32,19.4,40.9,19.3,40.6,19.48,40.46,19.3,40.4,19.74,40.1,20,39.87,20.15,39.6,20.4,39.28,20.73,38.96,21.1,39.03,20.9,38.8,21.1,38.5,21.15,38.3,21.43,38.37,21.77,38.34,22.4,38.36,22.8,38.22,23.15,38.1,22.97,37.95,22.6,38.05,22.1,38.22,21.73,38.24,21.35,38.2,21.1,37.85,21.3,37.65,21.65,37.3,21.69,36.91,21.75,36.8,21.95,36.75,22.1,37.02,22.35,36.6,22.48,36.39,22.55,36.75,22.8,36.75,23.2,36.44,23,36.8,22.9,37.3,22.8,37.55,23.1,37.3,23.45,37.45,23.15,37.6,23.05,37.88,23.5,38,23.65,37.93,24.02,37.65,24.05,38.15,23.6,38.47,23,38.75,22.6,38.87,23,39,22.95,39.35,23.2,39.15,23.3,39.25,22.9,39.65,22.65,40,22.6,40.4,22.92,40.62,22.85,40.4,23.35,40.2,23.35,39.95,23.75,39.95,23.45,40.2,23.7,40.2,23.98,39.97,23.82,40.3,24.35,40.15,23.9,40.42,23.75,40.7,24.4,40.93,25,40.95,25.87,40.85,26.1,40.6,26.75,40.62,26.2,40.07,26.7,40.42,27.4,40.75,27.6,40.98,28,41,28.95,41,29.07,41.22,28.1,41.6,28,42,27.7,42.4,27.48,42.5,27.75,42.68,27.91,43.2,28.47,43.36,28.6,43.8,28.65,44.17,28.8,44.6,29.6,44.85,29.66,45.17,29.65,45.4,28.75,45.25,28.2,45.45,28.6,46,30,46.4,29.2,47,28.3,47.95,26.5,48,25,47.75,23.5,47.98,22.8,47.9,21.8,47.4,21.2,46.4,20.3,46.15,19.6,46.17,18.8,45.9,18.4,45.75,17.7,45.85,17.2,46.2,16.5,46.5,16.2,46.85,15.6,46.7,14.6,46.45,13.7,46.5,13.4,46.2,13.6,45.9];
const ANAT = [29.15,41.2,29.02,41,29.4,40.75,28.9,40.5,28,40.42,27.4,40.4,26.7,40.32,26.15,39.95,26.1,39.5,26.9,39.55,26.8,38.95,26.75,38.65,27.1,38.42,26.35,38.3,26.8,38.05,27.25,37.85,27.35,37.03,28.2,37,28.05,36.65,28.9,36.65,29.3,36.2,30.4,36.3,30.6,36.85,31,36.85,31,41.1,30.2,41.2];
const CRETE = [23.55,35.3,23.6,35.6,24.1,35.55,24.3,35.37,25.1,35.36,25.75,35.33,26.3,35.25,26.15,35,25.1,34.95,24.7,35.05,23.6,35.23];
const ISLES = [[23,38.92,23.35,39,24.2,38.6,24.57,38,24.3,38.05,23.65,38.42], [25.9,39.3,26.3,39.38,26.6,39.05,26.1,39], [27.75,36.15,28.2,36.45,28.05,36.05], [19.7,39.8,19.95,39.75,20.05,39.4,19.85,39.5], [20.4,38.35,20.6,38.45,20.8,38.1,20.45,38.15], [25.9,38.55,26.15,38.5,26.05,38.2], [25.4,37.2,25.6,37.15,25.45,36.98]];
const BACK = [
  [12,45.75,13.2,45.7,13.75,45.8,14,45.7,16,46,18,45.6,21,46,22,47,28,47,28.4,45.3,29.6,45.35,30.2,45.85,31.5,46.5,31.5,49,12,49],
  [12,44.3,12.4,44.2,13.55,43.6,14,42.7,15,42,16.1,41.9,15.95,41.5,17.5,40.85,18.5,40.15,18.35,39.8,17.9,40.25,17,40.5,16.6,39.8,17.1,39,16.5,38.4,16,37.9,15.65,38,16.1,39,15.6,40,14,40.7,12,41.5],
  [12.4,37.6,13.4,38.15,15.6,38.25,15.1,36.7,14,37.1],
];

const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
const f = n => Math.round(n * 10) / 10;
const toPath = pts => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z';
function rng(seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
// Neravna linija između dvije tačke; isti ključ i smjer daju istu liniju za obje susjedne ćelije.
function wiggle(a, b, key, amp = .13, min = 9) {
  const flip = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
  if (flip) [a, b] = [b, a];
  const rnd = rng(key);
  const rec = (p, q) => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < min) return [p];
    const o = (rnd() - .5) * 2 * amp * d;
    const m = [(p[0] + q[0]) / 2 - (q[1] - p[1]) / d * o, (p[1] + q[1]) / 2 + (q[0] - p[0]) / d * o];
    return [...rec(p, m), ...rec(m, q)];
  };
  const out = [...rec(a, b), b];
  return flip ? out.reverse() : out;
}
function inside(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const coast = (flat, key) => {
  const pts = pairs(flat).map(p => project(...p));
  return pts.flatMap((p, i) => wiggle(p, pts[(i + 1) % pts.length], key + i, .1, 7).slice(0, -1));
};

function build() {
  const land = [coast(MAIN, 'm'), coast(ANAT, 'a'), coast(CRETE, 'k'), ...ISLES.map((s, i) => coast(s, 'i' + i))];
  const pts = R.map(r => project(r[2], r[3]));
  const adj = Object.fromEntries(R.map(r => [r[0], new Set()]));
  const link = (a, b) => { adj[a].add(b); adj[b].add(a); };
  const regions = R.map((r, i) => {
    let cell = [[-60, -60], [W + 60, -60], [W + 60, H + 60], [-60, H + 60]].map(p => ({ p, n: -1 })); // n: susjed preko ivice p -> sljedeća
    pts.forEach((q, j) => {
      if (j === i || !cell.length) return;
      const m = [(pts[i][0] + q[0]) / 2, (pts[i][1] + q[1]) / 2], d = [q[0] - pts[i][0], q[1] - pts[i][1]];
      const side = p => (p[0] - m[0]) * d[0] + (p[1] - m[1]) * d[1];
      const out = [];
      cell.forEach((v, k) => {
        const w = cell[(k + 1) % cell.length], a = side(v.p), b = side(w.p);
        const cut = () => { const t = a / (a - b); return [v.p[0] + (w.p[0] - v.p[0]) * t, v.p[1] + (w.p[1] - v.p[1]) * t]; };
        if (a <= 0) { out.push(v); if (b > 0) out.push({ p: cut(), n: j }); }
        else if (b <= 0) out.push({ p: cut(), n: v.n });
      });
      cell = out;
    });
    const path = cell.flatMap((v, k) => {
      const w = cell[(k + 1) % cell.length];
      if (v.n < 0) return [v.p];
      const line = wiggle(v.p, w.p, [r[0], R[v.n][0]].sort().join());
      const dry = line.filter(p => p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H && land.some(l => inside(p, l))).length;
      if (dry >= 4) link(r[0], R[v.n][0]);
      return line.slice(0, -1);
    });
    return { id: r[0], name: r[1], x: f(pts[i][0]), y: f(pts[i][1]), value: r[4], coast: !!r[5], path: toPath(path) };
  });
  SEA.forEach(s => link(...s));
  regions.forEach(r => { r.adj = [...adj[r.id]]; });
  return {
    w: W, h: H, regions, land: land.map(toPath).join(''), back: BACK.map((b, i) => toPath(coast(b, 'b' + i))).join(''),
    sea: SEA.filter(s => s.join() !== 'atika,moreja'), kmPerUnit: 111.2 / K,
  };
}
module.exports = { map: build(), project, unproject };
if (require.main === module) for (const r of module.exports.map.regions) console.log(r.name.padEnd(12), r.adj.join(' '));
