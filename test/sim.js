'use strict';
// Igra stotine cijelih partija u virtualnom vremenu i provjerava pravila, trajanje, pauzu i ravnotežu.
const assert = require('assert'), os = require('os');
const { Game, EMPIRES, MODES, THEMES, UNITS, TYPES } = require('../game');
function clock() {
  let t = 0, id = 0; const q = new Map();
  return { now: () => t, skip: ms => { t += ms; }, size: () => q.size, set: (fn, ms) => { q.set(++id, { at: t + ms, fn }); return id; }, clear: i => q.delete(i),
    step() { let best = null; for (const e of q) if (!best || e[1].at < best[1].at) best = e; if (!best) return false; q.delete(best[0]); t = Math.max(t, best[1].at); best[1].fn(); return true; } };
}
const LIMITS = [10, 15, 20, 30];
if (!process.argv[2]) { // dužine partije idu paralelno, svaka u svom procesu
  const { execFile } = require('child_process'), todo = LIMITS.flatMap(m => [[m, 2, 5], [m, 6, 7], [m, 8, 8]]), out = [];
  const worker = async () => { while (todo.length) { const m = todo.pop(); out.push(await new Promise((ok, no) => execFile(process.execPath, [__filename, ...m], { maxBuffer: 1e8 }, (e, o, err) => (e ? no(new Error(err)) : ok(JSON.parse(o)))))); } };
  Promise.all(Array.from({ length: Math.min(6, Math.max(1, os.cpus().length - 2)) }, worker)).then(() => report(LIMITS.map(m => merge(out.filter(x => x.limit === m)))), e => { console.error(e.message); process.exit(1); });
} else process.stdout.write(JSON.stringify(run(...process.argv.slice(2).map(Number))));

// Zbraja rezultate procesa koji su igrali istu dužinu partije.
const add = (a, b) => (typeof a === 'number' ? a + b : Array.isArray(a) ? a.concat(b) : Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, k in a && k in b ? add(a[k], b[k]) : k in a ? a[k] : b[k]])));
function merge(l) { const r = l.reduce(add); r.limit = l[0].limit; r.longest = Math.max(...l.map(x => x.longest)); return r; }
function run(minutes, from, to) {
  const r = { limit: minutes, games: 0, longest: 0, rounds: [], dom: 0, caps: 0, walls: 0, bat: 0, cine: 0, paused: 0, wiped: 0, asked: [], types: {}, modes: {}, units: {}, unitWins: {}, wins: {}, played: {} };
  const asked = new Set(), SECRET = ['answer', 'fact', 'why', 'notes', 'place'];
  for (let n = from; n <= to; n++) for (let k = 0; k < 40; k++) {
    const c = clock(), idle = k % 3 === 0, mode = MODES[k % 4].id; // svaka treća partija: čovjek koji nikad ništa ne klikne
    if (mode === 'savezi' && n % 2) continue;
    let g, seenBattle, lastPh, calls = 0; g = new Game(() => {
      const me = g.players.find(p => p.token);
      if (me && (g.phase !== lastPh || ++calls % 4 === 0)) { // svaki prelaz faze i svaka četvrta izmjena
        lastPh = g.phase;
        const v = g.view(me.token), s = JSON.stringify(v);
        if (g.phase === 'question') { assert(!SECRET.some(x => x in v.question), 'odgovor je procurio'); assert(!v.players.some(x => x.answer)); assert(!v.question.clues || g.paused || v.question.clues.length === g.cluesShown()); }
        if (g.phase === 'orders') assert(!v.arrows.length && (s.match(/"targets"/g) || []).length === 1 + v.me.allies.length, 'naredbe su procurile');
        if (g.phase !== 'finale' && g.phase !== 'end') assert(!v.result && !v.finale);
      }
      if (g.phase === 'question') { asked.add(g.question.cat); }
      if (g.phase === 'battle' && seenBattle !== g.battles) {
        seenBattle = g.battles; r.types[g.question.type] = (r.types[g.question.type] || 0) + 1;
        for (const b of g.battles) {
          r.bat++; const w = b.winner && g.byId(b.winner), f = b.from && g.byId(b.from);
          assert(!w || !f || !g.allied(w, f), 'napad na saveznika');
          for (const a of b.attackers) r.units[a.unit] = (r.units[a.unit] || 0) + 1;
          if (b.result === 'captured') { r.unitWins[b.unit] = (r.unitWins[b.unit] || 0) + 1; if (b.capital) r.caps++; }
          if (b.result === 'wall') r.walls++; if (b.cine) r.cine++;
        }
        assert(g.battles.filter(b => b.cine).length <= 1);
      }
    }, c);
    g.minutes = minutes; g.mode = mode; g.themes = k % 5 ? THEMES.map(t => t.id) : [THEMES[(k / 5 + n) % THEMES.length].id];
    if (k % 7 === 0) for (const t of THEMES) g.cats[t.id] = [t.cats[0].id];
    if (idle) assert.equal(g.action('t'.repeat(16), { type: 'join', name: 'Spavalo' }), undefined);
    while (g.players.length < n) assert.equal(g.addBot(), undefined);
    assert.equal(g.start(), undefined);
    let hold = 0, steps = 0;
    while (g.phase !== 'end') {
      if (++steps % 97 === 0) { // pauza za namaz usred partije
        const left = g.deadline - c.now(), ph = g.phase; g.pause(); assert.equal(c.size(), 0, 'tajmer radi u pauzi'); c.skip(20 * 60000); hold += 20; g.resume(); r.paused++;
        if (ph === 'question') assert.equal(g.phase, 'question'); else assert.equal(Math.round(g.deadline - c.now()), Math.round(left));
      }
      assert(c.step(), 'igra se zaglavila u fazi ' + g.phase);
      for (const p of g.players) { assert(p.gold >= 0 && p.gold <= 15); assert(p.capital === null ? !g.owned(p).length : g.land[p.capital].owner === p.id || g.phase === 'orders'); }
    }
    const mins = c.now() / 60000 - hold; assert(mins <= minutes + .6 * (hold / 20), `traje ${mins} od ${minutes}`); // prekinuto pitanje se ponovi, pa pauza smije dodati malo
    r.longest = Math.max(r.longest, mins); r.rounds.push(g.round); r.games++; if (g.result.dominated) r.dom++;
    const m = r.modes[mode] = r.modes[mode] || { n: 0, rounds: 0, dom: 0 }; m.n++; m.rounds += g.round; m.dom += !!g.result.dominated;
    r.wiped += g.result.ranking.filter(x => !x.regions).length;
    if (!idle && mode !== 'savezi') { const w = g.byId(g.result.ranking[0].id).empire; r.wins[w] = (r.wins[w] || 0) + 1; g.players.forEach(p => { r.played[p.empire] = (r.played[p.empire] || 0) + 1 / n; }); }
  }
  r.asked = [...asked]; return r;
}
function report(all) {
  const sum = k => all.reduce((s, a) => s + a[k], 0), rounds = all.flatMap(a => a.rounds), of = (k, id) => all.reduce((s, a) => s + (a[k][id] || 0), 0);
  console.log(`${sum('games')} partija u redu, ${sum('paused')} pauza. Runde ${Math.min(...rounds)}–${Math.max(...rounds)}, prosjek ${(rounds.reduce((a, b) => a + b) / rounds.length).toFixed(1)}.`);
  for (const a of all.sort((x, y) => x.limit - y.limit)) console.log(`  limit ${a.limit} min: najduža ${a.longest.toFixed(1)} min, ${(a.rounds.reduce((x, y) => x + y) / a.rounds.length).toFixed(1)} rundi`);
  console.log(`Bitaka ${sum('bat')}, filmskih scena ${sum('cine')}, probijene zidine ${sum('walls')}, pale prijestolnice ${sum('caps')}, dominacija ${sum('dom')}, bez zemlje na kraju ${sum('wiped')}`);
  for (const m of MODES) { const x = all.map(a => a.modes[m.id]).reduce((s, y) => ({ n: s.n + y.n, rounds: s.rounds + y.rounds, dom: s.dom + y.dom })); console.log(`  ${m.name.padEnd(20)} ${x.n} partija, ${(x.rounds / x.n).toFixed(1)} rundi, dominacija ${x.dom}`); }
  console.log('Jedinice (upotreba / uspjeh): ' + UNITS.map(u => `${u.name} ${of('units', u.id)}/${Math.round(100 * of('unitWins', u.id) / of('units', u.id))}%`).join(', '));
  console.log('Vrste pitanja: ' + TYPES.map(t => `${t.id} ${of('types', t.id)}`).join(', '));
  for (const t of TYPES) assert(of('types', t.id) > 0, 'vrsta se nikad ne pojavi: ' + t.id);
  assert.equal(new Set(all.flatMap(a => a.asked)).size, new Set(THEMES.flatMap(t => t.cats.map(c => c.name))).size, 'neka kategorija se ne pojavljuje');
  console.log('Pobjede u odnosu na očekivano (1 = pošteno):'); for (const e of EMPIRES) console.log('  ' + e.name.padEnd(24), (of('wins', e.id) / of('played', e.id)).toFixed(2));
}
