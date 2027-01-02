'use strict';
// Vrste pitanja: build pravi pitanje iz zapisa, grade ocjenjuje odgovor (0–100), bot odgovara umjesto računara.
// `spy` je pomoć koju dobija igrač koji napada dronom.
const { project, km } = require('../map');
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const perm = (v, n) => Array.isArray(v) && v.length === n && new Set(v).size === n && v.every(x => Number.isInteger(x) && x >= 0 && x < n);
const norm = s => String(s).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/dj/g, 'd').replace(/[^a-z0-9]/g, '');
function typo(a, b) { // najviše jedno slovo razlike
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}
const one = { // jedan tačan od četiri
  build: raw => { const options = shuffle(raw.a), answer = options.indexOf(raw.a[0]); return { pub: { options, img: raw.img }, answer, spy: { hide: shuffle([0, 1, 2, 3].filter(i => i !== answer)).slice(0, 2) } }; },
  valid: v => Number.isInteger(v) && v >= 0 && v < 4,
  bot: (q, good) => (good ? q.answer : rnd(4)),
};

const TYPES = {
  choice: { name: 'Jedan tačan odgovor', sec: 16, weight: 5, ...one, grade: (q, v, sp) => ({ right: v === q.answer, score: v === q.answer ? 60 + 40 * sp : 0, info: v === q.answer ? 'tačno' : 'netačno' }) },
  clues: {
    name: 'Ko sam ja?', sec: 26, weight: 2, ...one, step: 5,
    build: raw => { const b = one.build(raw); return { ...b, pub: { ...b.pub, total: raw.clues.length }, clues: raw.clues }; },
    grade: (q, v, sp) => ({ right: v === q.answer, score: v === q.answer ? 50 + 50 * sp : 0, info: v === q.answer ? 'pogođeno' : 'promašeno' }),
  },
  tf: {
    name: 'Tačno ili netačno', sec: 20, weight: 3, needs: 3,
    build: (raw, pool) => { const set = shuffle([raw, ...shuffle(pool.filter(x => x !== raw)).slice(0, 2)]); const i = rnd(3); return { text: 'Koje su tvrdnje tačne?', pub: { items: set.map(x => x.q) }, answer: set.map(x => x.a), why: set.map(x => x.f || ''), spy: { i, v: set[i].a } }; },
    valid: v => Array.isArray(v) && v.length === 3 && v.every(x => typeof x === 'boolean'),
    grade: (q, v, sp) => { const ok = v.filter((x, i) => x === q.answer[i]).length; return { right: ok === 3, score: ok === 3 ? 70 + 30 * sp : ok === 2 ? 35 : 0, info: `${ok} od 3` }; },
    bot: (q, good) => q.answer.map(x => (good || Math.random() < .5 ? x : !x)),
  },
  number: {
    name: 'Procijeni broj', sec: 22, weight: 3,
    build: raw => { const w = Math.max(2, Math.round((raw.max - raw.min) / 4)), lo = clamp(raw.a - Math.round(Math.random() * w), raw.min, raw.max - w); return { pub: { min: raw.min, max: raw.max, unit: raw.unit || '' }, tol: raw.tol, answer: raw.a, spy: { min: lo, max: lo + w } }; },
    valid: v => Number.isFinite(v),
    grade: (q, v, sp) => { const err = Math.abs(v - q.answer); return { right: err <= q.tol * .5, score: 94 * Math.exp(-err / q.tol) + 6 * sp, info: err ? `promašaj za ${err}` : 'u metu' }; },
    bot: (q, good) => Math.round(clamp(q.answer + (Math.random() - .5) * 2 * q.tol * (good ? .6 : 2.5), q.min, q.max)),
  },
  map: {
    name: 'Pokaži na karti', sec: 20, weight: 3,
    build: raw => { const [x, y] = project(raw.lon, raw.lat), a = Math.random() * 7, d = Math.random() * 70; return { pub: {}, place: raw.place, answer: { x, y }, spy: { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: 110 } }; },
    valid: v => !!v && Number.isFinite(v.x) && Number.isFinite(v.y) && v.x >= 0 && v.x <= 1600 && v.y >= 0 && v.y <= 820,
    clean: v => ({ x: v.x, y: v.y }),
    grade: (q, v, sp) => { const d = km(v, q.answer); return { right: d < 800, score: 94 * Math.exp(-Math.max(0, d - 150) / 1600) + 6 * sp, info: `${Math.round(d).toLocaleString('de-DE')} km daleko` }; },
    bot: (q, good) => { const o = () => (Math.random() - .5) * 2 * (good ? 35 : 260); return { x: clamp(q.answer.x + o(), 0, 1600), y: clamp(q.answer.y + o(), 0, 820) }; },
  },
  order: {
    name: 'Poredaj', sec: 28, weight: 2,
    build: raw => { const options = shuffle(raw.a.map(e => e[0])), answer = raw.a.map(e => options.indexOf(e[0])); return { pub: { options }, answer, notes: options.map(o => raw.a.find(e => e[0] === o)[1]), spy: { first: answer[0] } }; },
    valid: v => perm(v, 4),
    grade: (q, v, sp) => { let ok = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (q.answer.indexOf(v[i]) < q.answer.indexOf(v[j])) ok++; return { right: ok === 6, score: ok === 6 ? 75 + 25 * sp : ok * 11, info: ok === 6 ? 'sve na mjestu' : `${ok} od 6 odnosa` }; },
    bot: (q, good) => (good ? q.answer : shuffle(q.answer)),
  },
  match: {
    name: 'Spoji parove', sec: 32, weight: 2,
    build: raw => { const ps = shuffle(raw.a), right = shuffle(ps.map(x => x[1])), answer = ps.map(x => right.indexOf(x[1])), i = rnd(4); return { pub: { left: ps.map(x => x[0]), right }, answer, spy: { i, v: answer[i] } }; },
    valid: v => perm(v, 4),
    grade: (q, v, sp) => { const ok = v.filter((x, i) => x === q.answer[i]).length; return { right: ok === 4, score: ok === 4 ? 75 + 25 * sp : ok * 20, info: `${ok} od 4 para` }; },
    bot: (q, good) => (good ? q.answer : shuffle(q.answer)),
  },
  multi: {
    name: 'Označi sve tačne', sec: 25, weight: 2,
    build: raw => { const options = shuffle([...raw.yes, ...raw.no]), answer = options.map((o, i) => (raw.yes.includes(o) ? i : -1)).filter(i => i >= 0); return { pub: { options }, answer, spy: { count: answer.length, one: answer[rnd(answer.length)] } }; },
    valid: v => Array.isArray(v) && v.length <= 6 && new Set(v).size === v.length && v.every(x => Number.isInteger(x) && x >= 0 && x < 6),
    grade: (q, v, sp) => { const hit = v.filter(x => q.answer.includes(x)).length, bad = v.length - hit, n = q.answer.length, full = hit === n && !bad; return { right: full, score: full ? 75 + 25 * sp : 65 * Math.max(0, hit - bad) / n, info: `${hit} od ${n}${bad ? `, ${bad} pogrešno` : ''}` }; },
    bot: (q, good) => (good ? q.answer : shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3)),
  },
  sort: {
    name: 'Razvrstaj', sec: 28, weight: 2,
    build: raw => { const items = shuffle([...raw.a.map(x => [x, 0]), ...raw.b.map(x => [x, 1])]), two = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 2); return { pub: { bins: raw.bins, items: items.map(x => x[0]) }, answer: items.map(x => x[1]), spy: { known: two.map(i => [i, items[i][1]]) } }; },
    valid: v => Array.isArray(v) && v.length === 6 && v.every(x => x === 0 || x === 1),
    grade: (q, v, sp) => { const ok = v.filter((x, i) => x === q.answer[i]).length; return { right: ok === 6, score: ok === 6 ? 75 + 25 * sp : Math.max(0, ok - 3) * 22, info: `${ok} od 6` }; },
    bot: (q, good) => q.answer.map(x => (good || Math.random() < .55 ? x : 1 - x)),
  },
  type: {
    name: 'Upiši odgovor', sec: 25, weight: 3,
    build: raw => { const a = String(raw.a[0]), num = /^-?[\d.,]+$/.test(a); return { pub: { numeric: num, img: raw.img }, answer: a, accept: raw.a.map(String), spy: { hint: num ? `Broj cifara: ${a.replace(/\D/g, '').length}, počinje sa ${a[0]}` : `${a[0].toUpperCase()}${a.slice(1).replace(/[^\s-]/g, ' _')}` } }; },
    valid: v => typeof v === 'string' && v.length <= 40 && v.trim().length > 0,
    grade: (q, v, sp) => {
      const num = x => Number(String(x).trim().replace(',', '.'));
      const exact = q.numeric ? q.accept.some(a => num(a) === num(v)) : q.accept.some(a => norm(a) === norm(v));
      const near = !exact && !q.numeric && q.accept.some(a => norm(a).length >= 5 && typo(norm(a), norm(v)));
      return { right: exact || near, score: exact ? 75 + 25 * sp : near ? 65 + 20 * sp : 0, info: `„${v.trim()}“${near ? ' (priznato uz grešku)' : ''}` };
    },
    bot: (q, good) => (good ? q.answer : '?'),
  },
  anagram: {
    name: 'Složi riječ', sec: 32, weight: 2,
    build: raw => { const word = raw.a.toUpperCase(); let l; do l = shuffle([...word]); while (l.join('') === word); const used = [0, 1].reduce((u, k) => [...u, l.findIndex((c, i) => c === word[k] && !u.includes(i))], []); return { pub: { letters: l }, answer: word, spy: { start: used } }; },
    valid: (v, q) => perm(v, q.letters.length),
    grade: (q, v, sp) => { const s = v.map(i => q.letters[i]).join(''), ok = s === q.answer; return { right: ok, score: ok ? 70 + 30 * sp : 0, info: s }; },
    bot: (q, good) => { const u = []; if (good) for (const c of q.answer) u.push(q.letters.findIndex((x, i) => x === c && !u.includes(i))); return good ? u : shuffle(q.letters.map((_, i) => i)); },
  },
};
module.exports = { TYPES, shuffle, clamp, norm };
