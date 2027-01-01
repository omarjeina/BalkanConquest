'use strict';
// Igra stotine cijelih partija u virtualnom vremenu i provjerava pravila i trajanje.
const assert = require('assert');
const { Game, EMPIRES, MODES, THEMES } = require('../game');
const { map } = require('../map');
function clock() {
  let t = 0, id = 0; const q = new Map();
  return { now: () => t, set: (fn, ms) => { q.set(++id, { at: t + ms, fn }); return id; }, clear: i => q.delete(i),
    step() { const e = [...q].sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!e) return false; q.delete(e[0]); t = e[1].at; e[1].fn(); return true; } };
}
if (!process.argv[2]) { // tri dužine partije idu paralelno, svaka u svom procesu
  const { execFile } = require('child_process');
  Promise.all([10, 15, 20].map(m => new Promise((ok, no) => execFile(process.execPath, [__filename, m], (e, out, err) => (e ? no(new Error(err)) : ok(JSON.parse(out)))))))
    .then(report, e => { console.error(e.message); process.exit(1); });
} else run();
function run() {
const asked = new Set(), modes = {}, doms = {}, wins = {}, played = {}; let mostMins = 0, rounds = [], dom = 0, caps = 0, walls = 0, bat = 0, wiped = 0, games = 0;
for (const minutes of [Number(process.argv[2])]) for (let n = 2; n <= 6; n++) for (let k = 0; k < 80; k++) {
  const c = clock(), idle = k % 3 === 0; // svaka treća partija: jedan čovjek koji nikad ništa ne klikne
  let g; g = new Game(() => {
    for (const p of g.players) for (const o of g.players) if (o !== p && p.token) {
      const v = g.view(p.token), s = JSON.stringify(v);
      if (g.phase === 'question') { asked.add(v.question.cat); assert(!('answer' in v.question), 'odgovor je procurio'); assert(!v.players.some(x => x.answer)); }
      if (g.phase === 'orders') assert(!v.arrows.length && v.me.allies.length === (mode === 'savezi' ? n / 2 - 1 : 0) && (s.match(/"targets"/g) || []).length === 1 + v.me.allies.length, 'naredbe su procurile');
    }
    if (g.phase === 'battle' && g._seen !== g.battles) { g._seen = g.battles; for (const b of g.battles) { bat++; const w = b.winner && g.byId(b.winner), f = b.from && g.byId(b.from); assert(!w || !f || !g.allied(w, f), 'napad na saveznika'); assert(g.dice() ? b.def.die > 0 : b.def.die === 0); if (b.result === 'captured' && b.capital) caps++; if (b.result === 'wall') walls++; } }
  }, c);
  g.minutes = minutes;
  const mode = MODES[(k >> 1) % 4].id, themes = [['historija'], ['it'], ['islam'], ['it', 'islam'], ['historija', 'it', 'islam']][k % 5];
  if (mode === 'savezi' && n % 2) continue;
  g.mode = mode; g.themes = themes; if (k % 7 === 0) for (const t of THEMES) g.cats[t.id] = [t.cats[0].id];
  if (idle) { assert.equal(g.action('t'.repeat(16), { type: 'join', name: 'Spavalo' }), undefined); g.action('t'.repeat(16), { type: 'empire', id: EMPIRES[k % 8].id }); }
  while (g.players.length < n) assert.equal(g.addBot(), undefined);
  assert.equal(g.start(), undefined);
  while (g.phase !== 'end') {
    assert(c.step(), 'igra se zaglavila u fazi ' + g.phase);
    for (const p of g.players) { assert(p.gold >= 0 && p.gold <= 12); assert(p.capital === null ? !g.owned(p).length : g.land[p.capital].owner === p.id || g.phase === 'orders'); }
  }
  const mins = c.now() / 60000; assert(mins <= minutes, `traje ${mins} od ${minutes}`);
  mostMins = Math.max(mostMins, mins);
  rounds.push(g.round); games++; (modes[mode] = modes[mode] || []).push(g.round); if (g.result.dominated) doms[mode] = (doms[mode] || 0) + 1; if (g.result.dominated) dom++;
  wiped += g.result.ranking.filter(r => !r.points).length;
  if (!idle && mode === 'klasika') { const w = g.byId(g.result.ranking[0].id).empire; wins[w] = (wins[w] || 0) + 1; g.players.forEach(p => { played[p.empire] = (played[p.empire] || 0) + 1 / n; }); }
}
process.stdout.write(JSON.stringify({ asked: [...asked], modes, doms, games, longest: mostMins, limit: Number(process.argv[2]), rounds, dom, walls, caps, bat, wiped, wins, played }));
}
function report(all) {
  const sum = k => all.reduce((s, a) => s + a[k], 0), rounds = all.flatMap(a => a.rounds);
  console.log(`${sum('games')} partija u redu. Runde ${Math.min(...rounds)}–${Math.max(...rounds)}, prosjek ${(rounds.reduce((a, b) => a + b) / rounds.length).toFixed(1)}.`);
  for (const a of all) console.log(`  limit ${a.limit} min: najduža ${a.longest.toFixed(1)} min`);
  console.log(`Dominacija ${sum('dom')}, probijene zidine ${sum('walls')}, pale prijestolnice ${sum('caps')}, bitaka ${sum('bat')}, bez zemlje na kraju ${sum('wiped')}`);
  for (const m of MODES) { const r = all.flatMap(a => a.modes[m.id] || []); console.log(`  ${m.name.padEnd(14)} ${r.length} partija, prosjek ${(r.reduce((a, b) => a + b, 0) / r.length).toFixed(1)} rundi, dominacija ${all.reduce((s, a) => s + (a.doms[m.id] || 0), 0)}`); }
  const seen = new Set(all.flatMap(a => a.asked)); console.log('Kategorije postavljene:', [...seen].join(', '));
  assert.equal(seen.size, THEMES.flatMap(t => t.cats).length);
  console.log('Pobjede u odnosu na očekivano (1 = pošteno):');
  const t = (k, e) => all.reduce((s, a) => s + (a[k][e.id] || 0), 0);
  for (const e of EMPIRES) console.log('  ' + e.name.padEnd(24), (t('wins', e) / t('played', e)).toFixed(2));
}
