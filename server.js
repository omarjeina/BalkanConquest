'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { randomInt } = require('crypto');
const { Game, MAX_PLAYERS, ...rest } = require('./game');
const { map } = require('./map');
const vaktija = require('./vaktija');
const QRCode = require('./vendor/qrcode');

const ONLINE = (process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, ''); // Render sam postavlja ovu adresu
const MAX_ROOMS = 80, MAX_CLIENTS = 500, MAX_PER_ROOM = 40;
const REACTIONS = ['⚔️', '🔥', '👏', '🤝', '🚀', '🎯']; // bez likova
let port = Number(process.env.PORT) || 7777;
const lanIp = () => {
  const all = Object.entries(os.networkInterfaces()).filter(([n]) => !/^(docker|br-|veth|virbr|tun|tap|tailscale|vbox)/i.test(n))
    .flatMap(([, a]) => a).filter(a => a.family === 'IPv4' && !a.internal).map(a => a.address);
  return all.find(a => a.startsWith('192.168.')) || all.find(a => a.startsWith('10.')) || all[0] || 'localhost';
};
const url = () => ONLINE || `http://${lanIp()}:${port}`;
function qr(text) {
  const q = new QRCode(-1, 1); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 3} ${y + 3}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 6}v${n + 6}H0z"/><path d="${d}"/></svg>`;
}

// ---------- sobe ----------
const rooms = new Map();
const validCode = c => typeof c === 'string' && /^[A-Z]{4}$/.test(c);
const tokenOk = t => typeof t === 'string' && /^[a-z0-9]{16,64}$/.test(t);
class Room {
  constructor(code, open, city) {
    Object.assign(this, { code, open, city, clients: new Set(), emptyAt: Date.now(), react: new Map(), queued: false, key: '' });
    this.namaz = vaktija.status(city);
    this.game = new Game(() => this.push());
  }
  push() {
    if (this.queued) return;
    this.queued = true;
    setImmediate(() => { this.queued = false; this.clients.forEach(c => this.send(c)); });
  }
  send(c) {
    const n = vaktija.status(this.city);
    c.res.write(`data: ${JSON.stringify({ ...this.game.view(c.token), room: { code: this.code, open: this.open }, namaz: { city: n.city, cityName: n.cityName, next: n.next, sunrise: n.sunrise, locked: n.locked, waiting: !!this.game.paused && !n.locked } })}\n\n`);
  }
  online(t) { return [...this.clients].some(c => c.token === t); }
  /** Poziva se svake sekunde: zatvara sobu kad nastupi vakat i otvara je 20 minuta poslije. */
  tick() {
    const n = this.namaz = vaktija.status(this.city), g = this.game;
    if (n.locked && !g.paused) g.pause();
    if (!n.locked && g.paused && (g.phase === 'lobby' || g.phase === 'end')) g.resume(); // partiju u toku nastavljaju igrači kad se vrate
    const key = [n.locked && n.locked.name, n.next.name, n.next.soon, n.sunrise.soon].join();
    if (key !== this.key) { this.key = key; this.push(); }
  }
}
function createRoom(open, city) {
  if (rooms.size >= MAX_ROOMS) return null;
  let code; do code = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPRSTUVZ'[randomInt(20)]).join(''); while (rooms.has(code));
  const r = new Room(code, open, city); rooms.set(code, r);
  return r;
}
const publicRooms = () => [...rooms.values()].filter(r => r.open && r.clients.size && r.game.players.length).map(r => ({
  code: r.code, host: (r.game.host() || { name: 'bez domaćina' }).name, players: r.game.players.length, max: MAX_PLAYERS, mode: rest.MODES.find(m => m.id === r.game.mode).name,
  free: r.game.phase === 'lobby' && r.game.players.length < MAX_PLAYERS, locked: !!r.game.paused,
})).sort((a, b) => b.free - a.free || b.players - a.players).slice(0, 20);
setInterval(() => {
  for (const r of rooms.values()) {
    r.tick();
    // Prazna soba se briše; za vrijeme namaza čeka duže, jer telefoni tada s razlogom miruju.
    if (r.clients.size) r.emptyAt = Date.now();
    else if (Date.now() - r.emptyAt > (r.game.paused ? 75 : 10) * 60000) { r.game.clearTimers(); rooms.delete(r.code); }
  }
}, 1000);
setInterval(() => rooms.forEach(r => r.clients.forEach(c => c.res.write(': ping\n\n'))), 15000);
// Besplatni Render uspava server nakon 15 minuta bez posjeta, a s njim bi nestale i pauzirane partije.
if (ONLINE) setInterval(() => { if (rooms.size) fetch(ONLINE + '/zdravlje').catch(() => {}); }, 9 * 60000);

// ---------- ograničenja po adresi ----------
const buckets = new Map();
const ipOf = req => (ONLINE && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress;
function allow(ip, kind, max, perSec) {
  const k = kind + ip, now = Date.now(), b = buckets.get(k) || { n: max, t: now };
  b.n = Math.min(max, b.n + (now - b.t) / 1000 * perSec); b.t = now; buckets.set(k, b);
  if (b.n < 1) return false;
  b.n--; return true;
}
setInterval(() => { const old = Date.now() - 20 * 60000; for (const [k, b] of buckets) if (b.t < old) buckets.delete(k); }, 5 * 60000);

// ---------- datoteke ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.ttf': 'font/ttf', '.svg': 'image/svg+xml; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const PUB = path.join(__dirname, 'public'), FILES = new Set(fs.readdirSync(PUB));
const HEAD = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-cache',
  'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
function reply(req, res, code, type, body) {
  const head = { ...HEAD, 'Content-Type': type, Vary: 'Accept-Encoding' };
  if (body.length > 1400 && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(body); head['Content-Encoding'] = 'gzip'; }
  res.writeHead(code, head); res.end(req.method === 'HEAD' ? undefined : body);
}
const setup = JSON.stringify({ map, ...Object.fromEntries(Object.entries(rest).map(([k, v]) => [k.toLowerCase(), v])), maxPlayers: MAX_PLAYERS, reactions: REACTIONS, cities: vaktija.CITIES, city: vaktija.DEFAULT_CITY });

function act(m, ip) {
  if (!m || typeof m !== 'object' || !tokenOk(m.token) || typeof m.type !== 'string') return { error: 'Neispravan zahtjev.' };
  if (m.type === 'create' || m.type === 'quick') {
    const city = vaktija.validCity(m.city) ? m.city : vaktija.DEFAULT_CITY, lock = vaktija.status(city).locked;
    if (lock) return { error: `Vrijeme je za ${lock.name}. Igra se otvara za ${Math.ceil(lock.left / 60000)} min.` };
    if (m.type === 'quick') { const r = publicRooms().find(x => x.free && !x.locked); if (r) return { room: r.code }; }
    if (!allow(ip, 'room', 12, 1 / 60)) return { error: 'Previše novih soba. Sačekaj malo.' };
    const r = createRoom(m.type === 'quick' || !!m.open, city);
    return r ? { room: r.code } : { error: 'Server je pun. Pokušaj malo kasnije.' };
  }
  const room = validCode(m.room) && rooms.get(m.room);
  if (!room) return { error: 'Ta soba više ne postoji.', gone: true };
  const g = room.game, p = g.byToken(m.token), now = Date.now();
  room.tick();
  if (room.namaz.locked) return { error: `Vrijeme je za ${room.namaz.locked.name}. Nastavljamo poslije.` };
  if (m.type === 'resume') { if (!p) return { error: 'Samo igrači nastavljaju partiju.' }; g.resume(); return {}; }
  if (g.paused) return { error: 'Partija je pauzirana.' };
  if (m.type === 'react') {
    if (p && REACTIONS.includes(m.emoji) && now - (room.react.get(p.id) || 0) > 700) {
      room.react.set(p.id, now);
      room.clients.forEach(c => c.res.write(`event: react\ndata: ${JSON.stringify({ p: p.id, emoji: m.emoji })}\n\n`));
    }
    return {};
  }
  if (m.type === 'city' || m.type === 'open') {
    if (!p || p !== g.host() || g.phase !== 'lobby') return { error: 'Samo domaćin to mijenja, i to prije partije.' };
    if (m.type === 'open') room.open = !!m.value; else if (vaktija.validCity(m.value)) room.city = m.value;
    room.tick(); room.push(); return {};
  }
  const error = g.action(m.token, m);
  return error ? { error } : {};
}

const server = http.createServer((req, res) => {
  let u; try { u = new URL(req.url, 'http://x'); } catch { res.writeHead(400); return res.end(); }
  const json = (code, o) => reply(req, res, code, 'application/json; charset=utf-8', JSON.stringify(o)), ip = ipOf(req);
  if (!allow(ip, 'req', 240, 40)) return json(429, { error: 'Previše zahtjeva. Uspori malo.' });
  if (req.method === 'GET' || req.method === 'HEAD') {
    const f = u.pathname === '/' ? 'index.html' : u.pathname.slice(1);
    if (FILES.has(f)) return fs.readFile(path.join(PUB, f), (e, b) => (e ? reply(req, res, 500, 'text/plain', 'Greška') : reply(req, res, 200, MIME[path.extname(f)] || 'application/octet-stream', b)));
    if (u.pathname === '/zdravlje') return reply(req, res, 200, 'text/plain', 'ok');
    if (u.pathname === '/setup') return reply(req, res, 200, 'application/json; charset=utf-8', setup);
    if (u.pathname === '/sobe') return json(200, publicRooms());
    if (u.pathname === '/vakat') { const c = Number(u.searchParams.get('grad')); return json(200, vaktija.status(vaktija.validCity(c) ? c : vaktija.DEFAULT_CITY)); }
    if (u.pathname === '/adresa') return json(200, { url: url() });
    if (u.pathname === '/qr.svg') { const c = u.searchParams.get('soba'); return reply(req, res, 200, MIME['.svg'], qr(url() + (validCode(c) ? '/?soba=' + c : '/'))); }
    if (u.pathname === '/events') {
      const token = u.searchParams.get('t'), room = rooms.get(u.searchParams.get('soba'));
      if (!tokenOk(token)) return reply(req, res, 400, 'text/plain', 'Neispravan token');
      const total = [...rooms.values()].reduce((s, r) => s + r.clients.size, 0);
      res.writeHead(200, { ...HEAD, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      if (!room || total >= MAX_CLIENTS || room.clients.size >= MAX_PER_ROOM) return res.end(`event: gone\ndata: ${JSON.stringify(room ? 'Soba je puna gledalaca.' : 'Ta soba ne postoji ili je zatvorena.')}\n\n`);
      res.write('retry: 1000\n\n');
      const c = { token, res };
      room.clients.add(c); room.game.setConnected(token, true); room.send(c);
      req.on('close', () => {
        room.clients.delete(c);
        // Kratka pauza da osvježavanje stranice ne izbaci igrača.
        setTimeout(() => { if (!room.online(token)) room.game.setConnected(token, false); }, 4000);
        setTimeout(() => { if (!room.online(token) && room.game.phase === 'lobby' && !room.game.paused) room.game.action(token, { type: 'leave' }); }, 60000);
      });
      return;
    }
  }
  if (req.method === 'POST' && u.pathname === '/action') {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      let m; try { m = JSON.parse(body); } catch { return json(400, { error: 'Neispravan zahtjev.' }); }
      let out; try { out = act(m, ip); } catch (e) { console.error(e); out = { error: 'Greška na serveru.' }; }
      json(200, out);
    });
    return;
  }
  reply(req, res, 404, 'text/plain; charset=utf-8', 'Nema te stranice');
});
server.on('error', e => {
  if (e.code === 'EADDRINUSE' && !process.env.PORT && port < 7790) { port++; return server.listen(port, '0.0.0.0'); }
  console.error('Server se nije pokrenuo:', e.message); process.exit(1);
});
server.on('listening', () => console.log(`\n  SVJETSKA OSVAJANJA\n\n  Otvori na telefonu, računaru ili TV-u${ONLINE ? '' : ' (isti wifi)'}:\n\n     ${url()}\n\n  Zaustavi sa Ctrl+C.\n`));
server.listen(port, '0.0.0.0');
