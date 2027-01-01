'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { Game, EMPIRES, MODES, TEAMS, THEMES } = require('./game');
const { map } = require('./map');
const QRCode = require('./vendor/qrcode');

let port = Number(process.env.PORT) || 7777;
const lanIp = () => {
  const all = Object.entries(os.networkInterfaces()).filter(([n]) => !/^(docker|br-|veth|virbr|tun|tap|tailscale|vbox)/i.test(n))
    .flatMap(([, a]) => a).filter(a => a.family === 'IPv4' && !a.internal).map(a => a.address);
  return all.find(a => a.startsWith('192.168.')) || all.find(a => a.startsWith('10.')) || all[0] || 'localhost';
};
const url = () => `http://${lanIp()}:${port}`;
function qr(text) {
  const q = new QRCode(-1, 1); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 3} ${y + 3}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 6} ${n + 6}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 6}v${n + 6}H0z"/><path d="${d}"/></svg>`;
}

const FILES = { '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'], '/jost.ttf': ['jost.ttf', 'font/ttf'] };
const clients = new Set(); // { token, res }
const push = c => c.res.write(`data: ${JSON.stringify(game.view(c.token))}\n\n`);
let queued = false;
const game = new Game(() => {
  if (queued) return;
  queued = true;
  setImmediate(() => { queued = false; clients.forEach(push); });
});
const online = t => [...clients].some(c => c.token === t);
const tokenOk = t => typeof t === 'string' && /^[a-z0-9]{16,64}$/.test(t);
const REACTIONS = ['⚔️', '😂', '😱', '👑', '🤝', '🐍'];
const lastReact = new Map();

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const send = (code, type, body) => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(body); };
  if (req.method === 'GET' && FILES[u.pathname]) {
    const [f, type] = FILES[u.pathname];
    return fs.readFile(path.join(__dirname, 'public', f), (e, b) => (e ? send(500, 'text/plain', 'Greška') : send(200, type, b)));
  }
  if (req.method === 'GET' && u.pathname === '/setup') return send(200, 'application/json', JSON.stringify({ map, empires: EMPIRES, modes: MODES, teams: TEAMS, themes: THEMES, url: url(), reactions: REACTIONS }));
  if (req.method === 'GET' && u.pathname === '/qr.svg') return send(200, 'image/svg+xml', qr(url()));
  if (req.method === 'GET' && u.pathname === '/events') {
    const token = u.searchParams.get('t');
    if (!tokenOk(token)) return send(400, 'text/plain', 'Neispravan token');
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write('retry: 1000\n\n');
    const c = { token, res };
    clients.add(c); game.setConnected(token, true); push(c);
    req.on('close', () => {
      clients.delete(c);
      // Kratka pauza da osvježavanje stranice ne izbaci igrača.
      setTimeout(() => { if (!online(token)) game.setConnected(token, false); }, 3000);
      setTimeout(() => { if (!online(token) && game.phase === 'lobby') game.action(token, { type: 'leave' }); }, 45000);
    });
    return;
  }
  if (req.method === 'POST' && u.pathname === '/action') {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      let m; try { m = JSON.parse(body); } catch { return send(400, 'application/json', '{"error":"Neispravan zahtjev."}'); }
      if (!m || !tokenOk(m.token)) return send(400, 'application/json', '{"error":"Neispravan zahtjev."}');
      if (m.type === 'react') {
        const p = game.byToken(m.token), now = Date.now();
        if (p && REACTIONS.includes(m.emoji) && now - (lastReact.get(p.id) || 0) > 700) {
          lastReact.set(p.id, now);
          clients.forEach(c => c.res.write(`event: react\ndata: ${JSON.stringify({ p: p.id, emoji: m.emoji })}\n\n`));
        }
        return send(200, 'application/json', '{}');
      }
      let error; try { error = game.action(m.token, m); } catch (e) { console.error(e); error = 'Greška na serveru.'; }
      send(200, 'application/json', JSON.stringify(error ? { error } : {}));
    });
    return;
  }
  send(404, 'text/plain', 'Nema te stranice');
});
setInterval(() => clients.forEach(c => c.res.write(': ping\n\n')), 15000);

server.on('error', e => {
  if (e.code === 'EADDRINUSE' && !process.env.PORT && port < 7790) { port++; return server.listen(port, '0.0.0.0'); }
  console.error('Server se nije pokrenuo:', e.message); process.exit(1);
});
server.on('listening', () => console.log(`\n  BALKANSKA OSVAJANJA\n\n  Otvori na telefonu, računaru ili TV-u (isti wifi):\n\n     ${url()}\n\n  Zaustavi sa Ctrl+C.\n`));
server.listen(port, '0.0.0.0');
