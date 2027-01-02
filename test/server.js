'use strict';
// Diže pravi server na slobodnom portu i provjerava sobe, drugog igrača, loše ulaze i curenje odgovora.
const assert = require('assert'), { spawn } = require('child_process'), path = require('path');
const PORT = 7000 + Math.floor(Math.random() * 900), U = `http://127.0.0.1:${PORT}`, A = 'a'.repeat(32), B = 'b'.repeat(32);
// Test mora raditi i za vrijeme namaza, pa server pokreće sa satom pomjerenim u 10:00 (tada nema vakta).
const shift = `const r=Date.now,d=new Date();d.setHours(10,0,0,0);const o=d-r();Date.now=()=>r()+o;`;
const srv = spawn(process.execPath, ['-e', `${shift}require(${JSON.stringify(path.join(__dirname, '../server.js'))})`], { env: { ...process.env, PORT, TZ: 'Europe/Sarajevo' }, stdio: ['ignore', 'ignore', 'inherit'] });
const wait = ms => new Promise(r => setTimeout(r, ms));
const post = async body => (await fetch(U + '/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body) })).json().catch(() => ({ error: 'x' }));
async function listen(room, t) { // pretplata na stanje sobe
  const c = new AbortController(), r = await fetch(`${U}/events?soba=${room}&t=${t}`, { signal: c.signal }), box = { s: null, close: () => c.abort() };
  (async () => { let buf = ''; const d = new TextDecoder(); try { for await (const x of r.body) { buf += d.decode(x, { stream: true }); let i; while ((i = buf.indexOf('\n\n')) >= 0) { const m = buf.slice(0, i); buf = buf.slice(i + 2); if (m.startsWith('data: ')) box.s = JSON.parse(m.slice(6)); } } } catch {} })();
  return box;
}
(async () => {
  for (let i = 0; i < 40; i++) { try { await fetch(U + '/zdravlje'); break; } catch { await wait(100); } }
  for (const p of ['/', '/setup', '/sobe', '/vakat?grad=5', '/adresa', '/style.css', '/app.js', '/sw.js', '/jost.ttf', '/zdravlje']) assert.equal((await fetch(U + p)).status, 200, p);
  for (const p of ['/../server.js', '/%2e%2e/server.js', '/..%2fserver.js', '/nema', '/%E0%A4%A']) assert((await fetch(U + p)).status >= 400, p);
  for (const b of ['', '{', 'null', '[]', '5', { token: 'x', type: 'create' }, { token: A, type: 'join', room: 'ZZZZ' }, { token: A, type: '__proto__', room: {} }]) assert((await post(b)).error, 'prihvaćeno: ' + JSON.stringify(b));
  const { room } = await post({ token: A, type: 'create', open: false }); assert(/^[A-Z]{4}$/.test(room));
  const a = await listen(room, A), b = await listen(room, B); await wait(150);
  for (const [token, name] of [[A, 'Prvi'], [B, '<img src=x>']]) assert(!(await post({ token, type: 'join', room, name })).error);
  assert((await post({ token: B, type: 'start', room })).error, 'samo domaćin pokreće');
  assert(!(await post({ token: A, type: 'bot', room })).error);
  assert(!(await (await fetch(U + '/sobe')).json()).some(r => r.code === room), 'privatna soba je na spisku');
  for (const t of ['theme', 'cat', 'mode', 'minutes', 'team', 'empire', 'kick', 'city']) for (const id of ['constructor', '__proto__', null, {}, 1e9]) await post({ token: A, type: t, room, id, value: id, theme: id });
  await wait(1100); // ograničenje brzine
  assert(!(await post({ token: A, type: 'start', room })).error); await wait(200);
  assert.equal(a.s.phase, 'orders'); assert.equal(b.s.phase, 'orders');
  for (const targets of [null, 5, [null], [{ to: 'constructor', unit: 'tenk' }], [{ to: 'kina', unit: '__proto__' }], Array(50).fill({ to: 'kina', unit: 'tenk' })]) await post({ token: A, type: 'orders', room, targets });
  await wait(1100);
  const to = a.s.me.reach.pjesadija[0];
  assert(!(await post({ token: A, type: 'orders', room, targets: [{ to, unit: 'pjesadija' }], bunker: null, pzo: null })).error); await wait(150);
  assert.equal(a.s.me.orders.targets[0].to, to); assert(!JSON.stringify(b.s).includes('"targets":[{'), 'tuđa naredba se vidi');
  for (const [token, c] of [[A, a], [B, b]]) assert(!(await post({ token, type: 'orders', room, ...c.s.me.orders, ready: true })).error);
  for (let i = 0; i < 200 && a.s.phase !== 'question'; i++) await wait(100);
  assert.equal(a.s.phase, 'question'); for (const k of ['answer', 'fact', 'why', 'notes', 'place']) assert(!(k in a.s.question), 'odgovor je procurio');
  for (const value of [null, {}, 'constructor', [1, 2, 3], -1]) await post({ token: B, type: 'answer', room, value });
  b.close(); await wait(4400); assert.equal(a.s.players.find(p => p.name === '<img src=x>').connected, false);
  assert.equal((await fetch(U + '/zdravlje')).status, 200);
  a.close(); console.log('Server u redu: sobe, dva igrača, loši ulazi, privatnost naredbi i odgovora.');
})().then(() => { srv.kill(); process.exit(0); }, e => { console.error(e); srv.kill(); process.exit(1); });
