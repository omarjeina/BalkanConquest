'use strict';
// Provjerava oblik svakog pitanja i da tačan odgovor zaista dobije ocjenu „tačno“, kroz sve vrste.
const assert = require('assert');
const THEMES = require('../questions'), { TYPES, norm } = require('../questions/tipovi'), { project } = require('../map');
let total = 0; const per = {}, seen = new Map();
for (const [id, th] of Object.entries(THEMES)) {
  let sum = 0;
  for (const [cid, cat] of Object.entries(th.cats)) {
    assert(cat.name, id + '/' + cid);
    for (const [type, list] of Object.entries(cat)) {
      if (!Array.isArray(list)) continue;
      assert(TYPES[type], `nepoznata vrsta ${type}`);
      for (const x of list) for (let k = 0; k < (typeof x === 'function' ? 200 : 1); k++) {
        const raw = typeof x === 'function' ? x() : x, at = `${id}/${cid}/${type}: ${raw.q}`;
        assert(raw.q && (typeof x !== 'function' || !/undefined|NaN/.test(JSON.stringify(raw))), at);
        if (type === 'choice' || type === 'clues') { assert(raw.a.length === 4 && new Set(raw.a).size === 4 && raw.a.every(a => typeof a === 'string'), at + ' odgovori'); }
        if (type === 'clues') assert.equal(raw.clues.length, 4, at);
        if (type === 'number') assert(raw.a >= raw.min && raw.a <= raw.max && raw.tol > 0, at);
        if (type === 'map') { const [px, py] = project(raw.lon, raw.lat); assert(px >= 0 && px <= 1600 && py >= 0 && py <= 820, at); }
        if (type === 'order' || type === 'match') assert(raw.a.length === 4 && new Set(raw.a.map(e => e[0])).size === 4, at);
        if (type === 'match') assert.equal(new Set(raw.a.map(e => e[1])).size, 4, at);
        if (type === 'multi') assert(new Set([...raw.yes, ...raw.no]).size === 6 && raw.yes.length > 1, at);
        if (type === 'sort') assert(raw.a.length === 3 && raw.b.length === 3 && raw.bins.length === 2, at);
        if (type === 'tf') assert.equal(typeof raw.a, 'boolean', at);
        if (type === 'anagram') assert(raw.a.length >= 4 && raw.a.length <= 12 && !/\s/.test(raw.a), at);
        if (typeof x !== 'function' && type !== 'tf') { const key = type + norm(raw.q) + norm(JSON.stringify(raw.a || raw.yes)); assert(!seen.has(key), 'duplikat: ' + at); seen.set(key, 1); }
        if (type !== 'tf') {
          const T = TYPES[type], b = T.build(raw, list), q = { ...b.pub, ...b }, v = T.bot(q, true);
          assert(T.valid(v, q), at + ' valid');
          if (type !== 'number' && type !== 'map') assert(T.grade(q, v, 1).right, at + ' tačan odgovor nije priznat');
          assert(T.grade(q, v, 1).score <= 100.01, at);
          assert(b.spy && !/undefined|-1/.test(JSON.stringify(b.spy)) || type === 'map' || type === 'type', at + ' spy');
        }
      }
      total += list.length; sum += list.length; per[type] = (per[type] || 0) + list.length;
    }
  }
  const tf = Object.values(th.cats).flatMap(c => c.tf || []); if (tf.length) assert(tf.length >= 3, id + ' tf');
  console.log(th.name.padEnd(22), sum);
}
assert(TYPES.type.grade({ numeric: false, answer: 'Đerdap', accept: ['Đerdap'] }, 'djerdap', 1).right);
assert(!TYPES.type.grade({ numeric: true, answer: '124', accept: ['124'] }, '123', 1).right);
console.log('Ukupno', total, JSON.stringify(per));
