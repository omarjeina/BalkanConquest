'use strict';
// Za sve gradove, kroz cijelu godinu: zora ne postoji, a podsjetnik za sabah traje od 45 minuta prije izlaska sunca do izlaska.
const assert = require('assert'), v = require('../vaktija'), MIN = 60000;
for (let c = 0; c < v.CITIES.length; c++) for (let d = 0; d < 365; d += 5) {
  const t = new Date(Date.UTC(2027, 0, 1 + d)), list = v.day(c, { year: 2027, month: t.getUTCMonth() + 1, day: t.getUTCDate() }), [zora, sun, podne] = list;
  const at = (x, m) => v.status(c, x.at + m * MIN);
  for (const m of [-5, 0, 10]) { const s = at(zora, m); assert(!s.locked && !s.next.soon && s.next.name.startsWith('Podne'), 'zora se još koristi'); }
  assert(!at(sun, -46).sunrise.soon); assert(at(sun, -45).sunrise.soon); assert(at(sun, -1).sunrise.soon); assert(!at(sun, 0).sunrise.soon);
  assert(!at(sun, 1).locked); assert.equal(at(sun, -30).today.length, 5); assert(!at(sun, -30).today.some(x => /Zora|Sabah/.test(x.name)));
  for (const p of list.slice(2)) { assert(at(p, -10).next.soon && !at(p, -11).next.soon); assert(at(p, 0).locked && at(p, 19).locked && !at(p, 20).locked); assert.equal(at(p, 5).locked.name, p.name); }
}
console.log('Vaktija u redu.');
