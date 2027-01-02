'use strict';
// Karta svijeta: maska kopna (data/kopno.txt) je mreža šestouglova u Millerovoj projekciji.
// Svaki šestougao pripada teritoriji čije je sjeme najbliže, a susjedstvo slijedi iz mreže.
const fs = require('fs'), path = require('path');
const W = 1600, H = 820, HEX = 12.5, R = HEX / Math.sqrt(3), ROW = R * 1.5;
const rad = d => d * Math.PI / 180;
const miller = lat => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * rad(lat)));
const TOP = 4.60682508676 * 81 / 180, RANGE = Math.abs(miller(-59) - TOP);
const project = (lon, lat) => { let x = W * (180 + lon) / 360 - W / 30; if (x < 0) x += W; return [x, Math.abs(miller(lat) - TOP) / RANGE * H]; };
const unproject = (x, y) => {
  let lon = (x + W / 30) * 360 / W - 180; if (lon > 180) lon -= 360;
  return [lon, (Math.atan(Math.exp((TOP - y / H * RANGE) / 1.25)) - Math.PI / 4) / 0.4 * 180 / Math.PI];
};
const km = (a, b) => { // udaljenost dvije tačke na karti, po površini Zemlje
  const [lo1, la1] = unproject(a.x, a.y), [lo2, la2] = unproject(b.x, b.y), s = Math.sin(rad(la2 - la1) / 2), t = Math.sin(rad(lo2 - lo1) / 2);
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s * s + Math.cos(rad(la1)) * Math.cos(rad(la2)) * t * t)));
};

const CONTINENTS = {
  sam: { name: 'Sjeverna Amerika', bonus: 3 }, jam: { name: 'Južna Amerika', bonus: 1 }, evr: { name: 'Evropa', bonus: 5 },
  afr: { name: 'Afrika', bonus: 4 }, azi: { name: 'Azija', bonus: 7 }, oke: { name: 'Okeanija', bonus: 2 },
};
// id, ime, kontinent, vrijednost, sjemena [lon, lat]...
const LIST = [
  ['aljaska', 'Aljaska', 'sam', 1, [-152, 65], [-160, 59], [-142, 66]],
  ['jukon', 'Jukon', 'sam', 1, [-125, 62], [-118, 66], [-127, 55]],
  ['kanada', 'Kanada', 'sam', 2, [-100, 57], [-92, 53], [-108, 54], [-92, 70]],
  ['labrador', 'Labrador', 'sam', 1, [-72, 54], [-65, 50], [-72, 66], [-79, 48]],
  ['grenland', 'Grenland', 'sam', 1, [-41, 72], [-50, 66], [-35, 78], [-60, 77]],
  ['stjenjak', 'Stjenjak', 'sam', 2, [-117, 43], [-118, 36], [-108, 42]],
  ['prerija', 'Velike ravnice', 'sam', 1, [-97, 42], [-97, 35], [-101, 31]],
  ['atlantik', 'Atlantska obala', 'sam', 3, [-79, 40], [-83, 33], [-72, 43]],
  ['meksiko', 'Meksiko', 'sam', 2, [-102, 23], [-110, 28], [-97, 18]],
  ['karibi', 'Karibi', 'sam', 1, [-86, 13], [-78, 20], [-81, 8]],
  ['ande', 'Ande', 'jam', 1, [-76, -9], [-70, -16], [-79, -2]],
  ['orinoko', 'Orinoko', 'jam', 1, [-69, 6], [-61, 6], [-75, 7]],
  ['amazonija', 'Amazonija', 'jam', 1, [-60, -5], [-66, -7], [-53, -3]],
  ['brazil', 'Brazil', 'jam', 2, [-42, -9], [-46, -18], [-51, -13]],
  ['laplata', 'La Plata', 'jam', 1, [-60, -27], [-57, -33], [-52, -27], [-69, -28]],
  ['patagonija', 'Patagonija', 'jam', 1, [-69, -45], [-66, -39], [-71, -52]],
  ['island', 'Island', 'evr', 1, [-19, 65]],
  ['britanija', 'Britanija', 'evr', 2, [-2, 54], [-7, 53]],
  ['skandinavija', 'Skandinavija', 'evr', 1, [15, 63], [25, 66], [8, 60], [26, 62]],
  ['iberija', 'Iberija', 'evr', 1, [-4, 40]],
  ['zapad', 'Zapadna Evropa', 'evr', 3, [3, 47], [10, 51], [12, 43]],
  ['balkan', 'Balkan', 'evr', 2, [20, 44], [23, 40], [27, 45]],
  ['istok', 'Istočna Evropa', 'evr', 2, [30, 52], [38, 56], [22, 53], [40, 49]],
  ['sjever', 'Bijelo more', 'evr', 1, [42, 65], [52, 63], [36, 68]],
  ['magreb', 'Magreb', 'afr', 1, [0, 32], [-7, 30], [9, 33], [-12, 24]],
  ['sahara', 'Sahara', 'afr', 1, [8, 23], [18, 20], [0, 22]],
  ['egipat', 'Egipat', 'afr', 2, [28, 27], [30, 20], [20, 29]],
  ['gvineja', 'Zapadna Afrika', 'afr', 2, [-8, 11], [4, 10], [-14, 15]],
  ['rog', 'Rog Afrike', 'afr', 1, [42, 8], [48, 9], [37, 11]],
  ['kongo', 'Kongo', 'afr', 2, [20, 0], [14, 5], [25, -5]],
  ['savana', 'Velika jezera', 'afr', 1, [34, -2], [37, -8], [32, 4]],
  ['zambezi', 'Zambezi', 'afr', 1, [18, -13], [28, -15], [36, -15]],
  ['jug', 'Južna Afrika', 'afr', 2, [22, -30], [29, -26], [17, -23]],
  ['madagaskar', 'Madagaskar', 'afr', 1, [47, -19]],
  ['anadolija', 'Anadolija', 'azi', 2, [34, 39], [43, 40]],
  ['arabija', 'Arabija', 'azi', 2, [45, 24], [50, 18], [38, 31]],
  ['perzija', 'Perzija', 'azi', 1, [54, 33], [62, 31], [46, 34]],
  ['turkestan', 'Turkestan', 'azi', 1, [64, 43], [72, 48], [56, 47]],
  ['ural', 'Ural', 'azi', 1, [62, 60], [68, 66], [60, 55]],
  ['sibir', 'Sibir', 'azi', 2, [92, 62], [88, 56], [100, 68], [102, 57]],
  ['jakutija', 'Jakutija', 'azi', 1, [125, 66], [122, 58], [136, 62]],
  ['kamcatka', 'Kamčatka', 'azi', 1, [160, 65], [172, 66], [160, 56], [150, 62]],
  ['mongolija', 'Mongolija', 'azi', 1, [102, 47], [112, 46], [93, 47]],
  ['tibet', 'Tibet', 'azi', 1, [88, 33], [84, 39], [96, 35]],
  ['kina', 'Kina', 'azi', 3, [112, 32], [115, 26], [105, 30], [114, 38]],
  ['mandzurija', 'Mandžurija', 'azi', 1, [126, 45], [127, 37], [134, 48], [143, 51]],
  ['japan', 'Japan', 'azi', 2, [138, 36], [143, 43], [131, 33]],
  ['indija', 'Indija', 'azi', 3, [78, 22], [77, 13], [72, 28], [86, 24]],
  ['indokina', 'Indokina', 'azi', 1, [101, 17], [106, 14], [96, 21], [102, 5]],
  ['indonezija', 'Indonezija', 'oke', 2, [113, -1], [102, -2], [110, -7], [121, -3], [122, 12]],
  ['gvineja2', 'Nova Gvineja', 'oke', 1, [142, -6]],
  ['zaustralija', 'Zapadna Australija', 'oke', 1, [122, -26], [132, -20], [130, -28]],
  ['iaustralija', 'Istočna Australija', 'oke', 2, [146, -24], [145, -34], [142, -18]],
  ['zeland', 'Novi Zeland', 'oke', 1, [173, -41]],
];
// Morske rute: pješadija i letjelice ih koriste, tenkovi ne.
const SEA = [['kamcatka', 'aljaska'], ['labrador', 'grenland'], ['grenland', 'island'], ['island', 'britanija'], ['island', 'skandinavija'], ['britanija', 'zapad'], ['britanija', 'skandinavija'],
  ['skandinavija', 'zapad'], ['balkan', 'egipat'], ['balkan', 'anadolija'], ['zapad', 'magreb'], ['karibi', 'orinoko'], ['karibi', 'atlantik'], ['brazil', 'gvineja'], ['rog', 'arabija'],
  ['madagaskar', 'zambezi'], ['madagaskar', 'jug'], ['madagaskar', 'savana'], ['japan', 'mandzurija'], ['japan', 'kina'], ['japan', 'kamcatka'], ['indokina', 'indonezija'], ['kina', 'indonezija'],
  ['indonezija', 'gvineja2'], ['indonezija', 'zaustralija'], ['gvineja2', 'iaustralija'], ['iaustralija', 'zeland'], ['patagonija', 'zeland'], ['indija', 'rog'], ['jug', 'laplata'], ['japan', 'aljaska'], ['zapad', 'labrador']];

// Mali otoci bi na ovoj rezoluciji nestali, pa su dodati ručno.
const EXTRA = [[141, 43], [144, 43], [141, 40], [139.5, 37], [137, 35.5], [134, 34.5], [131, 33], [-4, 57], [-3, 55], [-2, 53], [0, 52], [-4, 51], [-8, 53], [175, -38], [173, -41], [171, -43.5], [169, -46], [176, -40],
  [-80, 22], [-77, 20.5], [-71, 19], [-80, 9], [-84, 10], [-86, 13], [98, 3], [101, 0], [104, -3], [107, -7], [111, -7.5], [112, 1], [115, 2], [114, -2], [121, -2], [121, 16], [123, 12], [125, 8], [134, -3], [138, -4], [142, -6], [146, -7], [14, 41], [16, 39.5], [24, 35.2], [81, 7]];
const mask = fs.readFileSync(path.join(__dirname, 'data/kopno.txt'), 'utf8').trim().split('\n').map(r => [...r]);
const center = (i, j) => [HEX / 2 + i * HEX + (j % 2 ? HEX / 2 : 0), R + j * ROW];
const around = (i, j) => { const o = j % 2; return [[i + 1, j], [i + o, j + 1], [i + o - 1, j + 1], [i - 1, j], [i + o - 1, j - 1], [i + o, j - 1]]; }; // desno, pa u smjeru kazaljke
for (const [lo, la] of EXTRA) { const [x, y] = project(lo, la), j = Math.round((y - R) / ROW); mask[j][Math.round((x - HEX / 2 - (j % 2 ? HEX / 2 : 0)) / HEX)] = '#'; }
const seeds = LIST.flatMap(([id, , , , ...s]) => s.map(([lo, la]) => [id, ...project(lo, la)]));
const cell = {};
mask.forEach((row, j) => row.forEach((c, i) => {
  if (c !== '#') return;
  const [x, y] = center(i, j);
  let best = null, bd = 1e9;
  for (const [id, sx, sy] of seeds) { const d = (x - sx) ** 2 + (y - sy) ** 2; if (d < bd) { bd = d; best = id; } }
  if (bd < 110 ** 2) cell[i + ',' + j] = best;
}));

const f = n => Math.round(n * 10) / 10;
const corner = (x, y, k) => [f(x + R * Math.cos(Math.PI / 180 * (60 * k - 30))), f(y + R * Math.sin(Math.PI / 180 * (60 * k - 30)))];
function outline(cells, same) { // spaja vanjske ivice šestouglova u zatvorene linije
  const next = new Map();
  for (const [i, j] of cells) {
    const [x, y] = center(i, j);
    around(i, j).forEach(([a, b], k) => { if (!same(a, b)) next.set(corner(x, y, k).join(' '), corner(x, y, k + 1).join(' ')); });
  }
  let d = '';
  while (next.size) { const s = next.keys().next().value; let p = s, pts = []; while (next.has(p)) { pts.push(p); const q = next.get(p); next.delete(p); p = q; } d += 'M' + pts.join('L') + 'Z'; }
  return d;
}
const all = Object.keys(cell).map(k => k.split(',').map(Number));
const adj = Object.fromEntries(LIST.map(r => [r[0], new Set()])), land = Object.fromEntries(LIST.map(r => [r[0], new Set()]));
for (const [i, j] of all) for (const [a, b] of around(i, j)) { const p = cell[i + ',' + j], q = cell[a + ',' + b]; if (q && q !== p) { land[p].add(q); adj[p].add(q); } }
for (const [a, b] of SEA) { adj[a].add(b); adj[b].add(a); }

const regions = LIST.map(([id, name, continent, value]) => {
  const mine = all.filter(([i, j]) => cell[i + ',' + j] === id);
  const cs = mine.map(([i, j]) => center(i, j));
  // Oznaka stoji na šestouglu koji je najdublje u teritoriji.
  const edge = mine.filter(([i, j]) => around(i, j).some(([a, b]) => cell[a + ',' + b] !== id)).map(([i, j]) => center(i, j));
  const mx = cs.reduce((s, c) => s + c[0], 0) / cs.length, my = cs.reduce((s, c) => s + c[1], 0) / cs.length;
  const spot = cs.map(c => [Math.min(40, ...edge.map(e => Math.hypot(e[0] - c[0], e[1] - c[1]))) * 2.2 - Math.hypot(c[0] - mx, c[1] - my), c]).sort((a, b) => b[0] - a[0])[0][1];
  return { id, name, continent, value, x: f(spot[0]), y: f(spot[1]), size: mine.length, coast: mine.some(([i, j]) => around(i, j).some(([a, b]) => !cell[a + ',' + b])),
    path: outline(mine, (a, b) => cell[a + ',' + b] === id), adj: [...adj[id]], land: [...land[id]] };
});
const coast = outline(all, (a, b) => !!cell[a + ',' + b]);
module.exports = { map: { w: W, h: H, regions, sea: SEA, hex: HEX, coast, continents: CONTINENTS }, project, unproject, km };
