'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const coin = n => `<span class="coin">${n}${ic('coin')}</span>`;
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const params = new URLSearchParams(location.search), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ?igrac=2 u adresi daje zasebnog igrača u istom pregledniku (za probu).
const KEY = 'so-token' + (params.get('igrac') || '');
let token = store.get(KEY);
if (!token) { token = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store.set(KEY, token); }

let setup, S = null, room = (params.get('soba') || '').toUpperCase() || null, es = null, E = {}, U = {}, R = {};
let deadline = 0, phaseLen = 1, lastPhase = '', panelKey = '', draft = null, sent = false, lastTick = 0, tool = 'pjesadija', before = null, started = 0, film = null, myCity = null, rooms = [], openRoom = false, url = '';
let vakat = null, vakatAt = 0; // zadnji podaci o namazu i trenutak prijema

async function act(type, data = {}) {
  try {
    const r = await (await fetch('/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, type, room, ...data }) })).json();
    if (r.error) toast(r.error);
    if (r.gone) leave();
    return r.error ? null : r;
  } catch { toast('Server ne odgovara. Provjeri vezu.'); return null; }
}
let toastT;
function toast(t) { $('#toast').textContent = t; $('#toast').classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('show'), 3200); }

// ---------- karta ----------
const player = id => S && S.players.find(p => p.id === id);
const colorOf = id => (player(id) ? E[player(id).empire].color : NEUTRAL);
const meP = () => S && S.me && player(S.me.id);
const swatch = (e, w = 160, h = 46) => `<svg class="sw" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h${w}v${h}H0z" fill="${e ? `url(#k-${e})` : NEUTRAL}"/></svg>`;
const inMapQ = () => S && S.question && S.question.type === 'map' && (S.phase === 'question' || S.phase === 'answer');
const elapsed = () => S.battleLen * 1000 - (deadline - Date.now());
const IMPACT = .6; // dio animacije kad padne udar i otkrije se ishod
const shownBattles = () => (S && S.phase === 'battle' ? S.battles.filter(b => elapsed() > (b.at + b.dur * IMPACT) * 1000).length : 0);
const armed = () => S && S.phase === 'orders' && S.me && !S.me.ready;
const isBuild = t => t === 'bunker' || t === 'pzo';
const canHit = id => (isBuild(tool) ? S.land[id].owner === S.me.id && !S.land[id][tool] : (S.me.reach[tool] || []).includes(id));
const pin = (x, y, color, label = '') => `<g transform="translate(${x} ${y}) scale(${Karta.unit()})"><path d="M0 0L-9 -19A12 12 0 1 1 9 -19Z" fill="${color}" stroke="#06202A" stroke-width="2.500"/>${label ? `<text class="name" font-size="12" y="-40">${esc(label)}</text>` : ''}</g>`;

function paintMap() {
  if (!setup) return;
  const live = S && S.phase !== 'lobby', geo = inMapQ(), ordering = armed(), n = shownBattles(), pending = {};
  if (S && S.phase === 'battle') S.battles.slice(n).forEach(b => { pending[b.region] = b; });
  const demo = id => (S ? (S.players.find(p => setup.empires.find(e => e.id === p.empire).capital === id) || {}).empire : DEMO[id]);
  $('#map').classList.toggle('blind', !!geo); $('#map').classList.toggle('pick', !!ordering);
  document.querySelectorAll('.cell').forEach(c => {
    const id = c.dataset.r, owner = live ? (pending[id] ? pending[id].from : S.land[id].owner) : null, emp = live ? owner && player(owner) && player(owner).empire : demo(id);
    c.style.fill = geo || !emp ? NEUTRAL : `url(#k-${emp})`;
    c.classList.toggle('dimmed', !!ordering && !canHit(id) && owner !== S.me.id);
    c.classList.toggle('can', !!ordering && canHit(id));
  });
  const ring = (id, c) => `<path class="ring ${c}" d="${R[id].path}"/>`;
  let over = '', top = '';
  if (S && S.phase === 'orders') {
    if (S.hill) over += ring(S.hill, 'hill');
    if (S.event && S.event.region) over += ring(S.event.region, 'event');
    if (S.me) { over += S.me.allies.flatMap(a => a.targets.map(t => ring(t.to, 'ally'))).join('') + S.me.orders.targets.map(t => ring(t.to, 'aim')).join(''); for (const k of ['bunker', 'pzo']) if (S.me.orders[k]) over += ring(S.me.orders[k], 'build'); }
  }
  if (S && S.phase === 'reveal') top = S.arrows.map((a, i) => {
    const t = R[a.to], f = a.from ? R[a.from] : { x: t.x - 130, y: t.y - 90 }, mx = (f.x + t.x) / 2 + (t.y - f.y) * .2, my = (f.y + t.y) / 2 - Math.abs(t.x - f.x) * .2, d = `M${f.x} ${f.y}Q${mx} ${my} ${t.x} ${t.y}`, u = Karta.unit(), dl = `style="animation-delay:${i * .12}s"`;
    return `<path class="arrowbg" pathLength="1" d="${d}" ${dl}/><path class="arrow" pathLength="1" d="${d}" stroke="${colorOf(a.p)}" ${dl}/><g class="pop" ${dl}><image href="${ikona(a.unit, colorOf(a.p))}" x="${t.x - 24 * u}" y="${t.y - 30 * u}" width="${48 * u}" height="${27 * u}"/></g>`;
  }).join('');
  if (S && S.phase === 'battle' && n) { const b = S.battles[n - 1]; over += `<path class="flash" d="${R[b.region].path}"/>` + ring(b.region, b.result === 'held' ? 'build' : 'aim'); }
  if (geo) {
    const q = S.question;
    if (S.phase === 'question') {
      if (q.spy) top += `<circle cx="${q.spy.x}" cy="${q.spy.y}" r="${q.spy.r}" class="hintarea"/>`;
      if (draft) top += pin(draft.x, draft.y, '#FF5A3C');
    } else {
      S.players.forEach(p => { if (p.answer && p.answer.value) { const a = p.answer.value; top += `<path d="M${a.x} ${a.y}L${q.answer.x} ${q.answer.y}" class="miss" stroke="${colorOf(p.id)}"/>` + pin(a.x, a.y, colorOf(p.id), p.name); } });
      top += `<circle cx="${q.answer.x}" cy="${q.answer.y}" r="${7 * Karta.unit()}" fill="#fff" stroke="#FF5A3C" stroke-width="${5 * Karta.unit()}"/>`;
    }
  }
  $('#over').innerHTML = over; $('#top-layer').innerHTML = top;
  paintLabels();
}
function paintLabels() { // natpisi zadržavaju veličinu na ekranu i skrivaju se kad nema mjesta
  const g = $('#labels'); if (!g || !setup) return;
  if (inMapQ()) { g.innerHTML = ''; return; }
  const u = Karta.unit(), live = S && S.phase !== 'lobby', n = shownBattles(), old = live && S.phase === 'battle' && n < S.battles.length && before;
  g.innerHTML = setup.map.regions.map(r => {
    const room = Math.sqrt(r.size) * 12.5 / u, chosen = armed() && S.me.orders.targets.some(t => t.to === r.id), marks = [];
    if (live) {
      const l = old ? before.land[r.id] : S.land[r.id], v = S.values[r.id], cap = (old ? before.caps : S.players.map(p => p.capital)).includes(r.id);
      if (v > 1) marks.push(`<circle r="8" fill="${l.bonus ? '#FFC93C' : '#F4FAF9'}" stroke="#06202A" stroke-width="1.800"/><text class="val" y="4">${v}</text>`);
      if (S.hill === r.id) marks.push('<use href="#i-core" x="-11" y="-11" width="22" height="22" class="mcore"/>');
      if (cap) marks.push('<use href="#i-star" x="-9" y="-10" width="19" height="19" class="mstar"/>');
      if (l.bunker) marks.push('<use href="#i-bunker" x="-8" y="-9" width="17" height="17" class="mdef"/>');
      if (l.pzo) marks.push('<use href="#i-pzo" x="-8" y="-9" width="17" height="17" class="mdef"/>');
    }
    const name = chosen || room > r.name.length * 5.3 + 8, w = 18;
    return `<g transform="translate(${r.x} ${r.y}) scale(${u})">${name ? `<text class="name" y="${marks.length ? -4 : 4}">${r.name}</text>` : ''}${marks.map((m, i) => `<g transform="translate(${(i - (marks.length - 1) / 2) * w} ${name ? 10 : 0})">${m}</g>`).join('')}</g>`;
  }).join('');
}
const DEMO = {}; // početna strana: podijeljen svijet i povremeni napadi
function demoMap() { const caps = setup.empires.map(e => R[e.capital]); for (const r of setup.map.regions) DEMO[r.id] = caps.map(c => [Math.hypot(c.x - r.x, c.y - r.y), c.id]).sort((a, b) => a[0] - b[0])[0]; for (const k in DEMO) DEMO[k] = setup.empires.find(e => e.capital === DEMO[k][1]).id; }
setInterval(() => {
  if (!setup || room || document.hidden || calm || !$('#vakat').hidden) return;
  const edge = setup.map.regions.flatMap(r => r.adj.filter(a => DEMO[a] !== DEMO[r.id] && Math.abs(R[a].x - r.x) < 700).map(a => [r.id, a])), [a, b] = edge[Math.floor(Math.random() * edge.length)], win = Math.random() < .55, emp = DEMO[a];
  Karta.attack(a, b, setup.units[Math.floor(Math.random() * 5)].id, E[emp].color, { dur: 1700, win, quiet: true });
  if (win) setTimeout(() => { if (!room) { DEMO[b] = emp; paintMap(); } }, 1700);
}, 2300);

function tapMap({ region, x, y }) {
  if (!S) return;
  if (S.phase === 'lobby' && region && S.me) { const e = setup.empires.find(e => e.capital === region); if (e) act('empire', { id: e.id }); return; }
  if (S.phase === 'question' && S.question.type === 'map' && S.me && !sent) { draft = { x: lim(x, 0, 1600), y: lim(y, 0, 820) }; Zvuk.play('klik'); paintMap(); const b = $('#lock'); if (b) b.disabled = false; return; }
  if (region && armed()) tapRegion(region);
}
const spend = o => o.targets.reduce((s, t) => s + S.me.cost.units[t.unit], 0) + (o.targets.length > 1 ? S.me.cost.second : 0) + ((o.bunker ? 1 : 0) + (o.pzo ? 1 : 0)) * S.me.cost.build;
function tapRegion(id) {
  const o = { targets: [...S.me.orders.targets], bunker: S.me.orders.bunker, pzo: S.me.orders.pzo }, r = R[id], mine = S.land[id].owner === S.me.id, had = o.targets.find(t => t.to === id);
  if (isBuild(tool)) {
    if (!mine) return toast('Odbranu gradiš samo na svojoj teritoriji.');
    if (S.land[id][tool]) return toast(`${r.name} to već ima.`);
    o[tool] = o[tool] === id ? null : id;
  } else if (mine) return toast('To je tvoje. Za odbranu prvo izaberi Bunker ili PZO.');
  else if (had && had.unit === tool) o.targets = o.targets.filter(t => t !== had);
  else if (!canHit(id)) { const can = setup.units.filter(u => S.me.reach[u.id].includes(id)).map(u => u.name); return toast(can.length ? `${U[tool].name}: predaleko. Ovdje mogu: ${can.join(', ')}.` : 'To je teritorija tvog saveznika.'); }
  else {
    const t = { to: id, unit: tool }, keep = o.targets.filter(x => x !== had).slice(0, 1); // treći napad zamjenjuje drugi
    o.targets = [...keep, t];
    if (spend(o) > meP().gold) o.targets = [t]; // nema za oba: ostaje novi
  }
  sendOrders(o);
}
const sendOrders = (o, ready) => {
  if (spend(o) > meP().gold) return toast('Nemaš dovoljno kredita.');
  Zvuk.play(ready ? 'zakljucaj' : 'klik');
  if (!ready) { S.me.orders = o; render(); }
  act('orders', { ...o, ready });
};

// ---------- dijelovi ploče ----------
const playerList = () => `<ul class="players">${S.players.map(p => `<li class="${S.me && p.id === S.me.id ? 'me' : ''} ${p.connected ? '' : 'off'}">${swatch(p.empire, 34, 44)}<div><b>${esc(p.name)}</b><small>${p.connected ? `${p.team === null ? '' : setup.teams[p.team] + ', '}${E[p.empire].name}, ${p.regions} ${plural(p.regions, 'teritorija', 'teritorije', 'teritorija')}${p.conts.length ? ' + ' + p.conts.map(c => setup.map.continents[c].name).join(', ') : ''}` : 'veza prekinuta'}</small></div><span>${p.done ? '✓ ' : ''}${coin(p.gold)}</span><span class="pts" title="Bodovi">${p.points}</span></li>`).join('')}</ul>`;
const reactions = () => (S.me ? `<div class="react">${setup.reactions.map(r => `<button data-react="${r}" aria-label="Pošalji ${r}">${r}</button>`).join('')}</div>` : '');
const teamPts = t => S.players.filter(p => p.team === t).reduce((n, p) => n + p.points, 0);
const teamScore = () => (S.mode === 'savezi' ? `<div class="teams">${setup.teams.map((n, t) => `<div class="${S.me && meP().team === t ? 'mine' : ''}"><b>${n}</b><strong>${teamPts(t)}</strong></div>`).join('')}</div>` : '');
const eventBox = () => teamScore() + (S.event ? `<div class="event"><b>${esc(S.event.name)}</b>${esc(S.event.text)}</div>` : '') + (S.hill ? `<div class="event core"><b>${ic('core')} Jezgro: ${R[S.hill].name}</b>Pješadija ga može napasti odasvud. Ko ga drži na kraju runde dobija ${setup.rules.hill} boda.</div>` : '');
const price = n => (n ? coin(n) : '<span class="free">besplatno</span>');
const unitImg = (u, col) => `<img src="${ikona(u, col)}" alt="" width="84" height="48">`;
const cityPick = (id, dis = '') => `<label class="city"><span>Vaktija za</span><select id="${id}" ${dis}>${setup.cities.map((c, i) => `<option value="${i}" ${i === (id === 'grad-soba' ? S.namaz.city : myCity) ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`;
const notifyBtn = () => ('Notification' in window && isSecureContext && Notification.permission === 'default' ? '<button class="btn" data-act="notify">Uključi obavijesti o namazu</button>' : '');
const settings = host => {
  const dis = host ? '' : 'disabled';
  return `<h2>Način igre</h2><div class="picks">${setup.modes.map(m => `<button class="pick" data-mode="${m.id}" aria-pressed="${S.mode === m.id}" ${dis}><b>${m.name}</b><small>${m.text}</small></button>`).join('')}</div>
    <h2>Teme pitanja</h2><div class="chips">${setup.themes.map(t => `<button class="chip" data-theme="${t.id}" aria-pressed="${S.themes.includes(t.id)}" title="${t.text}" ${dis}>${t.name}</button>`).join('')}</div>
    ${host ? `<div class="row"><button class="btn" data-act="sve">Sve teme</button><button class="btn" data-act="jedna">Samo jedna</button></div>` : ''}
    <details class="cats"><summary>Kategorije unutar tema</summary>${setup.themes.filter(t => S.themes.includes(t.id) && t.cats.length > 1).map(t => `<div role="group" aria-label="${t.name}"><b>${t.name}</b><div class="chips">${t.cats.map(c => `<button class="chip" data-cat="${c.id}" data-of="${t.id}" aria-pressed="${S.cats[t.id].includes(c.id)}" ${dis}>${c.name}</button>`).join('')}</div></div>`).join('')}</details>`;
};
const savedName = () => { const i = $('#name'); return i ? i.value : store.get('so-ime') || ''; };
const vakatStrip = () => (vakat && vakat.today ? `<div class="vaktija"><b>${esc(vakat.cityName)} danas</b><div>${vakat.today.map(v => `<span class="${v.name === vakat.next.name && v.time === vakat.next.time ? 'next' : ''}">${esc(v.name.replace(' sunca', ''))}<strong>${v.time}</strong></span>`).join('')}</div></div>` : '<div class="vaktija" hidden></div>');

const panels = {
  home() {
    return `<div class="lobby"><h1>Svjetska osvajanja</h1>
      <p class="lead">Osam izmišljenih imperija, jedna karta i tvoje znanje. Biraš koga napadaš i čime, a pitanje odlučuje ko pobjeđuje.</p>
      <label class="field"><span>Tvoje ime</span><input id="name" maxlength="14" autocomplete="nickname" value="${esc(savedName())}"></label>
      <button class="big" data-act="quick">Brza igra online</button>
      <div class="make"><button class="btn strong" data-act="create">Napravi sobu za društvo</button><label class="check"><input type="checkbox" id="javna" ${openRoom ? 'checked' : ''}> Neka je svi mogu naći</label></div>
      <form class="join" id="join"><input id="kod" maxlength="4" placeholder="KOD SOBE" aria-label="Kod sobe" autocomplete="off" autocapitalize="characters"><button class="btn strong">Uđi</button></form>
      ${rooms.length ? `<h2>Otvorene sobe</h2><ul class="rooms">${rooms.map(r => `<li><div><b>${esc(r.host)}</b><small>${esc(r.mode)}, ${r.players}/${r.max}${r.locked ? ', pauza za namaz' : r.free ? '' : ', u toku'}</small></div><button class="btn" data-room="${r.code}">${r.free ? 'Uđi' : 'Gledaj'}</button></li>`).join('')}</ul>` : ''}
      <button class="btn" data-act="help">Uputstvo za igranje</button>
      ${vakatStrip()}<div class="row">${cityPick('grad')}${notifyBtn()}</div>
      <p class="hint">Deset minuta prije namaza stiže obavijest, a prvih 20 minuta vakta igra je zatvorena. Za sabah stiže samo podsjetnik prije izlaska sunca. Vrijeme je iz vaktije sa vaktija.ba.</p></div>`;
  },
  lobby() {
    const me = meP(), host = me && S.host === me.id, enough = S.players.length > 1, mins = Math.floor((S.namaz.next.left - (Date.now() - vakatAt)) / 60000);
    const seats = S.players.map(p => `<li class="${me && p.id === me.id ? 'me' : ''}">${swatch(p.empire, 34, 44)}<div><b>${esc(p.name)}</b><small>${E[p.empire].name}${p.id === S.host ? ', domaćin' : ''}</small></div>${p.team === null ? '<span></span>' : `<button class="chip" data-team="${p.id}" ${host || (me && p.id === me.id) ? '' : 'disabled'} aria-label="${setup.teams[p.team]}, prebaci u drugi savez">${setup.teams[p.team]} ⇄</button>`}${host && p.id !== me.id ? `<button class="plain" data-kick="${p.id}" aria-label="Ukloni ${esc(p.name)}">✕</button>` : '<span></span>'}</li>`).join('');
    return `<div class="lobby"><div class="roomhead"><div><span class="hint">${S.room.open ? 'Javna soba' : 'Privatna soba'}</span><strong class="code">${S.room.code}</strong></div><button class="btn" data-act="izlaz">Izađi</button></div>
      ${me ? '' : `<form class="join" id="enter"><input id="name" maxlength="14" placeholder="Tvoje ime" aria-label="Tvoje ime" autocomplete="nickname" value="${esc(savedName())}"><button class="btn strong">Uđi u igru</button></form>`}
      <div class="invite"><img src="/qr.svg?soba=${S.room.code}" alt="QR kod za ulazak u sobu"><div><b>${esc(url.replace(/^https?:\/\//, ''))}</b><span class="hint">${/^https/.test(url) ? 'Pošalji link ili neka skeniraju kod.' : 'Na istom wifiju skeniraj kod ili upiši adresu, pa kod sobe.'}</span><button class="btn" data-act="podijeli">Kopiraj link</button></div></div>
      <h2>Igrači (${S.players.length}/${setup.maxPlayers})</h2><ul class="players">${seats}</ul>
      ${host ? `<button class="btn" data-act="bot" ${S.players.length >= setup.maxPlayers ? 'disabled' : ''}>Dodaj bota</button>` : ''}
      ${me ? `<h2>Tvoja imperija</h2><div class="emps">${setup.empires.map(e => {
        const o = S.players.find(p => p.empire === e.id), mine = o === me, taken = o && !mine && !o.bot;
        return `<button class="emp" data-emp="${e.id}" aria-pressed="${mine}" ${taken ? 'disabled' : ''}>${swatch(e.id)}<div><b>${e.name}</b><small>${o && !mine ? esc(o.name) : e.motto}</small><em>${e.power}</em><small>${e.text}</small></div></button>`;
      }).join('')}</div>${settings(host)}` : ''}
      ${host ? `<h2>Trajanje</h2><div class="row" role="group" aria-label="Trajanje partije">${[10, 15, 20, 30].map(m => `<button class="btn" data-min="${m}" aria-pressed="${S.minutes === m}">${m} min</button>`).join('')}</div>
        <div class="row">${cityPick('grad-soba')}<label class="check"><input type="checkbox" id="javna-soba" ${S.room.open ? 'checked' : ''}> Javna soba</label></div>` : ''}
      ${mins < S.minutes ? `<p class="soon">${esc(S.namaz.next.name)} je za ${mins} min. Partija će se tada pauzirati i nastaviti poslije namaza.</p>` : ''}
      ${host ? `<div class="sticky"><button class="big" data-act="start" ${enough ? '' : 'disabled'}>${enough ? 'Započni rat znanja' : 'Trebaju bar dva igrača'}</button></div>` : me ? `<p class="hint">Partiju od ${S.minutes} minuta pokreće ${esc((player(S.host) || {}).name || 'domaćin')}.</p>` : ''}
      <div class="row"><button class="btn" data-act="help">Uputstvo</button>${notifyBtn()}</div></div>`;
  },
  orders() {
    if (!S.me) return `${eventBox()}<h2>Imperije planiraju napade</h2>${playerList()}`;
    const o = S.me.orders, p = meP(), left = p.gold - spend(o), c = S.me.cost;
    if (S.me.ready) return `${eventBox()}<h2>Naredbe su zaključane</h2><p class="hint">Čekamo ostale.</p>${reactions()}${playerList()}`;
    const tools = [...setup.units.map(u => ({ id: u.id, name: u.name, cost: c.units[u.id], img: unitImg(u.id, E[p.empire].color), off: !S.me.reach[u.id].length })), { id: 'bunker', name: 'Bunker', cost: c.build, img: ic('bunker') }, { id: 'pzo', name: 'PZO', cost: c.build, img: ic('pzo') }];
    const text = tool === 'bunker' ? `Čuva tvoju teritoriju od pješadije i tenkova (−${setup.bonus.bunker} napadaču).` : tool === 'pzo' ? `Protivzračna odbrana: čuva od dronova, aviona i raketa (−${setup.bonus.pzo} napadaču).` : U[tool].text + (U[tool].power ? ` Snaga +${U[tool].power}.` : '');
    const list = setup.map.regions.filter(r => canHit(r.id)).sort((a, b) => S.values[b.id] - S.values[a.id] || a.name.localeCompare(b.name));
    return `${eventBox()}<h2>${p.regions ? 'Izaberi čime, pa dodirni metu' : 'Nemaš više zemlje. Digni ustanak bilo gdje!'}</h2>
      <div class="tools">${tools.map(t => `<button data-tool="${t.id}" aria-pressed="${tool === t.id}" class="${t.cost > left && tool !== t.id ? 'poor' : ''}" ${t.off ? 'disabled' : ''}>${t.img}<b>${t.name}</b>${t.cost ? coin(t.cost) : '<span class="free">0</span>'}</button>`).join('')}</div>
      <p class="tooltext">${text}</p>
      <details class="targets" ${targetsOpen ? 'open' : ''}><summary>Mete na listi (${list.length})</summary><div class="chips">${list.slice(0, 54).map(r => { const l = S.land[r.id], on = o.targets.some(t => t.to === r.id) || o.bunker === r.id || o.pzo === r.id; return `<button class="chip" data-region="${r.id}" aria-pressed="${on}"><i class="dot" style="background:${colorOf(l.owner)}"></i>${r.name} <b>${S.values[r.id]}</b>${l.bunker ? ic('bunker') : ''}${l.pzo ? ic('pzo') : ''}</button>`; }).join('')}</div></details>
      <div class="orders">${o.targets.map((t, i) => `<div class="aim"><span>${U[t.unit].name} → <b>${R[t.to].name}</b></span><span>${price(c.units[t.unit] + (i ? c.second : 0))}<button class="plain" data-drop="${t.to}" aria-label="Otkaži napad">✕</button></span></div>`).join('')}
        ${o.targets.length < 2 ? `<div class="empty">${o.targets.length ? `Drugi napad${c.second ? `: doplata ${c.second} ${plural(c.second, 'kredit', 'kredita', 'kredita')}` : ' je ove runde bez doplate'}` : 'Još nema napada'}</div>` : ''}
        ${['bunker', 'pzo'].filter(k => o[k]).map(k => `<div class="build"><span>${k === 'pzo' ? 'PZO' : 'Bunker'} → <b>${R[o[k]].name}</b></span><span>${price(c.build)}<button class="plain" data-nobuild="${k}" aria-label="Otkaži gradnju">✕</button></span></div>`).join('')}</div>
      <div class="sticky"><button class="big" data-act="ready">${o.targets.length ? 'Zaključaj naredbe' : 'Preskoči napad'} <small>ostaje ${left}</small></button></div>${playerList()}`;
  },
  reveal() {
    const fog = S.event && S.event.id === 'sateliti';
    return `<h2>${fog ? 'Sateliti ne rade. Ko koga napada?' : S.arrows.length ? 'Jedinice kreću!' : 'Niko ne napada'}</h2><div class="orders">${S.arrows.map(a => {
      const own = S.land[a.to].owner;
      return `<div class="attack" style="--c:${colorOf(a.p)}">${unitImg(a.unit, colorOf(a.p))}<span><b>${esc(player(a.p).name)}</b> → ${R[a.to].name}</span><span class="hint">${own ? esc(player(own).name) : 'slobodna'}</span></div>`;
    }).join('')}</div>${reactions()}`;
  },
  question() {
    const q = S.question, can = S.me && !sent, v = Pitanja.V[q.type];
    const body = S.me ? v.html(q, draft, can, q.spy) : v.look ? v.look(q) : v.html(q, v.start(q), false);
    return `<p class="cat">${esc(q.theme)}: ${esc(q.cat)}<span>${esc(q.kind)}</span></p><p class="q">${esc(q.text)}</p>${q.spy ? '<p class="spy">Tvoj dron je javio dio odgovora.</p>' : ''}${body}
      ${S.me && !['choice', 'clues'].includes(q.type) ? `<button class="big" id="lock" data-act="lock" ${can && v.ready(q, draft) ? '' : 'disabled'}>${sent ? 'Odgovor je poslan' : 'Potvrdi odgovor'}</button>` : ''}<p class="hint" id="waiting"></p>`;
  },
  answer() {
    const q = S.question, me = meP();
    return `<p class="q small">${esc(q.text)}</p>${Pitanja.V[q.type].after(q, me && me.answer.value)}${q.fact ? `<div class="fact"><b>Zanimljivo</b>${esc(q.fact)}</div>` : ''}
      <h2>Snaga za bitku</h2><ul class="scores">${[...S.players].sort((a, b) => b.answer.score - a.answer.score).map(p => `<li class="${me && p.id === me.id ? 'me' : ''}"><b>${esc(p.name)}</b><div class="track"><i style="width:${p.answer.score}%;background:${colorOf(p.id)}"></i><span>${esc(p.answer.info)}</span></div><strong>${p.answer.score}</strong></li>`).join('')}</ul>`;
  },
  battle() {
    const n = shownBattles(), all = n === S.battles.length;
    if (!S.battles.length) return `<h2>Mir u svijetu. Ovu rundu niko nije napao.</h2>${S.crowned ? `<p>${esc(player(S.crowned).name)} drži jezgro i dobija ${setup.rules.hill} boda.</p>` : ''}${playerList()}`;
    const line = (name, col, x) => `<p><span><i class="dot" style="background:${col}"></i>${esc(name)}<small>${[x.score ? `znanje ${x.score}` : '', ...x.bonus.map(b => `${b[0]} ${b[1] > 0 ? '+' : '−'}${Math.abs(b[1])}`)].filter(Boolean).join(', ')}</small></span><strong>${x.total}</strong></p>`;
    const shown = S.battles.slice(0, n).reverse().map((b, i) => {
      const w = b.winner && player(b.winner), foe = b.from && player(b.from), text = b.result === 'captured' ? `osvaja ${w.name}` : b.result === 'wall' ? 'zidine probijene!' : 'odbranjeno';
      return `<div class="battle ${i ? '' : 'now'}"><h3><span>${R[b.region].name}</span><span class="${b.result === 'held' ? 'hint' : 'won'}">${esc(text)}</span></h3>${b.attackers.map(a => line(player(a.p).name + (a.score ? '' : ' (pogrešan odgovor)'), colorOf(a.p), a)).join('')}${line(foe ? foe.name : 'Posada', foe ? colorOf(foe.id) : NEUTRAL, b.def)}${b.loot ? `<small>${esc(w.name)} uzima ${b.loot} ${plural(b.loot, 'kredit', 'kredita', 'kredita')} iz prijestolnice.</small>` : ''}</div>`;
    }).join('');
    const hill = S.hill && all ? `<div class="event core"><b>${ic('core')} ${S.crowned ? `${esc(player(S.crowned).name)} drži jezgro: ${setup.rules.hill} boda` : 'Jezgro niko nije uzeo'}</b></div>` : '';
    return `<h2>${!all ? 'Bitka u toku…' : S.final ? 'Posljednja bitka je gotova' : 'Bitke su gotove'}</h2>${hill}${all ? teamScore() : ''}${shown}${reactions()}${all ? playerList() : ''}`;
  },
  finale() { const f = S.finale, w = player(f.p); return `<h1>${f.team === null ? esc(w.name) : setup.teams[f.team]}</h1><p>Završni udarac: ${U[f.unit].name.toLowerCase()}${f.region ? `, ${R[f.region].name}` : ''}.</p>`; },
  end() {
    const r = S.result, tm = r.teams && r.teams[0], pts = (tm || r.ranking[0]).points, w = player(tm ? r.ranking.find(x => player(x.id).team === tm.team).id : r.ranking[0].id), host = S.me && S.host === S.me.id;
    return `<svg class="crown-band" width="100%" aria-hidden="true"><rect width="100%" height="100%" fill="url(#k-${w.empire})"/></svg>
      <h1 class="end">${tm ? `${setup.teams[tm.team]} vlada svijetom` : `${esc(w.name)} vlada svijetom`}</h1>
      <p>${tm ? S.players.filter(p => p.team === tm.team).map(p => esc(p.name)).join(', ') + ':' : E[w.empire].name + ':'} ${r.dominated ? `${tm ? '70 %' : 'pola'} svijeta i trenutna pobjeda` : `${pts} ${plural(pts, 'bod', 'boda', 'bodova')}`} nakon ${S.round} ${plural(S.round, 'runde', 'runde', 'rundi')} i ${r.minutes} min.</p>${teamScore()}
      <ul class="players">${r.ranking.map(x => { const p = player(x.id); return `<li class="${S.me && x.id === S.me.id ? 'me' : ''}">${swatch(p.empire, 34, 44)}<div><b>${esc(p.name)}</b><small>osvojeno ${x.won}, odbranjeno ${x.held}, tačno ${x.correct} od ${x.answered}</small></div><span></span><span class="pts">${x.points}</span></li>`; }).join('')}</ul>
      ${r.titles.length ? `<div class="orders">${r.titles.map(t => `<div><span><b>${t[0]}</b> <span class="hint">${t[1]}</span></span><b>${esc(player(t[2]).name)}</b></div>`).join('')}</div>` : ''}
      ${reactions()}${host ? '<button class="big" data-act="lobby">Nova partija</button>' : '<p class="hint">Domaćin pokreće novu partiju.</p>'}<button class="btn" data-act="izlaz">Izađi iz sobe</button>`;
  },
};
let targetsOpen = false;
const TITLES = { lobby: 'Predvorje', orders: 'Naredbe', reveal: 'Pokret', question: 'Pitanje', answer: 'Odgovor', battle: 'Bitke', finale: 'Završni udarac', end: 'Kraj' };

// ---------- uputstvo ----------
function rules() {
  const u = setup.units, b = setup.bonus, c = Object.entries(setup.map.continents), B = (n, t) => `<tr><td>${t}</td><td>${n > 0 ? '+' : '−'}${Math.abs(n)}</td></tr>`;
  return `<div class="rules"><div class="ruleshead"><h2>Uputstvo</h2><button class="btn" data-close="1">Zatvori</button></div>
    <h3>Cilj</h3><p>Osvoji što vrijedniji dio svijeta. Ko na kraju ima <b>najviše bodova</b>, pobjeđuje. Ako neko ranije uzme <b>pola ukupne vrijednosti svijeta</b> (u Savezima 70 %), pobjeđuje odmah.</p>
    <h3>Kako teče runda</h3><ol>
      <li><b>Naredbe.</b> Svi istovremeno i tajno biraju čime i koga napadaju, do dva napada. Možeš graditi i odbranu.</li>
      <li><b>Pokret.</b> Na karti se vidi ko je krenuo na koga.</li>
      <li><b>Pitanje.</b> Svi dobiju isto pitanje. Što tačnije i brže odgovoriš, to imaš više snage (0 do 100).</li>
      <li><b>Bitke.</b> Snaga iz odgovora i dodaci se saberu. Napadač osvaja samo ako je <b>jači</b> od branioca. Ako odgovoriš pogrešno, tvoji napadi propadaju. Nema kockice ni sreće.</li></ol>
    <h3>Kako se osvajaju bodovi</h3><ul>
      <li>Svaka teritorija vrijedi 1 do 3 boda. Broj piše na karti, a gdje ga nema, vrijedi 1.</li>
      <li>Prijestolnica (zvijezda) vrijedi 2 boda više.</li>
      <li>Ko drži <b>cijeli kontinent</b>, dobija dodatak: ${c.map(([, x]) => `${x.name} +${x.bonus}`).join(', ')}.</li>
      <li>Novo nalazište diže vrijednost teritorije za 2. Jezgro, u istoimenom načinu igre, donosi ${setup.rules.hill} boda svake runde.</li></ul>
    <h3>Jedinice</h3><div class="scroll"><table class="units"><tr><th></th><th>Cijena</th><th>Snaga</th><th>Domet</th></tr>${u.map(x => `<tr><td>${unitImg(x.id)}<b>${x.name}</b><small>${x.text}</small></td><td>${x.cost}</td><td>+${x.power}</td><td>${x.range > 9 ? 'cijeli svijet' : x.range === 1 ? 'susjed' : 'do ' + x.range}</td></tr>`).join('')}</table></div>
    <h3>Odbrana</h3><p><b>Bunker</b> slabi pješadiju i tenkove za ${b.bunker}. <b>PZO</b> slabi dronove, avione i rakete za ${b.pzo}. Svaki košta ${setup.rules.build} kredita i ostaje dok teritorija ne padne. Prijestolnica ima zidine: prvi uspješan napad ih samo probije, a drugi je osvaja. Raketa ih ruši odmah.</p>
    <h3>Dodaci u bitki</h3><table>${B(b.home, 'branilac, domaći teren')}${B(b.wall, 'branilac, zidine prijestolnice')}${B(b.siege, 'branilac, za svaki dodatni napad na njega iste runde')}${B(b.ally, 'napadač, kad saveznik napada isto mjesto')}${B(b.uprising, 'napadač koji je ostao bez zemlje')}</table><p>Slobodnu teritoriju čuva posada: 22, i još 8 za svaki bod vrijednosti iznad prvog.</p>
    <h3>Krediti</h3><ul><li>Počinješ sa ${setup.rules.startGold}, a možeš imati najviše ${setup.rules.maxGold}.</li><li>Svake runde: 1 kredit i još 1 na svake 4 teritorije.</li><li>Svaki tačan odgovor donosi 1 kredit. Uči i zarađuj!</li><li>Drugi napad u rundi ima doplatu ${setup.rules.second}.</li><li>Ko osvoji prijestolnicu, uzima do 5 kredita protivnika.</li></ul>
    <h3>Vrste pitanja</h3><p>${setup.types.map(t => t.name).join(', ')}.</p>
    <h3>Savjeti</h3><ul><li>Dron je odličan kad nisi siguran u znanje: suzi ti izbor.</li><li>Nadmoćnog igrača napadnite zajedno. Svaki dodatni napad slabi njegovu odbranu.</li><li>Ko ostane bez zemlje nije ispao: diže ustanak bilo gdje.</li></ul>
    <h3>Namaz</h3><p>Deset minuta prije podne, ikindije, akšama i jacije stiže obavijest. Kad nastupi vakat, igra se zatvara na 20 minuta, a partija se pauzira i čeka vas. Za sabah stiže podsjetnik 45 minuta prije izlaska sunca, bez zatvaranja igre. Vremena su iz vaktije sa vaktija.ba za grad koji izabereš.</p>
    <h3>Ekran ostaje upaljen</h3><p id="ekran">${esc(ekranStanje())}</p></div>`;
}
function openRules() { const d = $('#uputstvo'); d.innerHTML = rules(); d.showModal(); d.scrollTop = 0; }

// ---------- namaz ----------
const AJETI = [
  ['„Vjernicima je propisano da u određeno vrijeme molitvu obavljaju.“', 'Kur’an, En-Nisa, 103'], ['„Molitva, zaista, odvraća od razvrata i od svega što je ružno.“', 'Kur’an, El-Ankebut, 45'], ['„A srca se doista, kad se Allah pomene, smiruju!“', 'Kur’an, Er-Ra’d, 28'],
  ['Upitan koje je djelo Allahu najdraže, Poslanik, a.s., odgovorio je: „Namaz u njegovo vrijeme.“', 'Buhari i Muslim'], ['Namaz u džematu vrjedniji je od namaza pojedinca dvadeset i sedam puta.', 'Hadis, Buhari i Muslim'],
];
function setVakat(v) { vakat = { ...vakat, ...v }; vakatAt = Date.now(); paintVakat(); }
async function loadVakat() { try { const v = await (await fetch('/vakat?grad=' + myCity)).json(); if (!room) { setVakat({ ...v, waiting: false }); if (!S) { const s = $('.vaktija'); if (s) s.outerHTML = vakatStrip(); } } } catch {} }
let vakatKey = '';
function paintVakat() { // zove se svake sekunde
  if (!vakat) return;
  const gone = Date.now() - vakatAt, left = vakat.next.left - gone, lock = vakat.locked && vakat.locked.left - gone > 0 ? vakat.locked : null, soon = !lock && left > 0 && left <= 600000, sun = vakat.sunrise.left - gone, sabah = sun > 0 && sun <= 2700000;
  const bar = $('#namaz'); bar.hidden = !soon && !sabah;
  if (soon || sabah) {
    const text = sabah ? 'Sabah ističe uskoro. Klanjaj prije izlaska sunca!' : `${vakat.next.name} je uskoro`; if (bar.textContent !== text) bar.innerHTML = `<b>${esc(text)}</b>`;
    const id = new Date().toDateString() + (sabah ? 'Sabah' : vakat.next.name); if (store.get('so-javljeno') !== id) { store.set('so-javljeno', id); Zvuk.play('obavijest'); notify(text); }
  }
  if (!room && left <= 0 && gone > 1500) { vakatAt = Date.now(); loadVakat(); }
  const el = $('#vakat'), wait = !lock && vakat.waiting && S && S.phase !== 'lobby' && S.phase !== 'end', key = lock ? 'L' + lock.name : wait ? 'W' : '';
  if (key !== vakatKey) {
    vakatKey = key; el.hidden = !key; $('#main').inert = !!key;
    if (key) { closeFilm(); Karta.clear(); if ($('#uputstvo').open) $('#uputstvo').close(); }
    const a = AJETI[Math.floor(Math.random() * AJETI.length)], niche = '<svg class="mihrab" viewBox="0 0 200 250" aria-hidden="true"><path d="M10 250V110C10 60 70 50 100 8c30 42 90 52 90 102v140h-22V118c0-34-42-44-68-76-26 32-68 42-68 76v132z"/><path d="M50 250V126c0-22 30-30 50-52 20 22 50 30 50 52v124z" opacity=".35"/></svg>';
    if (lock) { el.innerHTML = `${niche}<h1 id="vakat-h">Vrijeme je za ${esc(lock.name)}</h1><p class="ajet">${a[0]}<cite>${a[1]}</cite></p><p>Igra je zatvorena i ${S && S.phase !== 'lobby' ? 'vaša partija čeka tačno gdje je stala' : 'čeka te'}. Otvara se za</p><strong id="vakat-t"></strong><p class="dim">${esc(vakat.cityName)}, vakat je nastupio u ${lock.time}. Izvor: vaktija.ba</p>`; notify(`Nastupio je vakat: ${lock.name}`, 'Ostavi igru i klanjaj. Partija te čeka.'); }
    else if (wait) el.innerHTML = `${niche}<h1 id="vakat-h">Neka je kabul namaz</h1><p>Partija je pauzirana. Kad se svi vrate, nastavite gdje ste stali.</p><p class="dim" id="tu"></p>${S.me ? '<button class="big" data-act="resume">Nastavi partiju</button>' : ''}`;
  }
  if (lock) $('#vakat-t').textContent = mmss(lock.left - gone);
  if (wait && $('#tu')) { const h = S.players.filter(p => !p.bot); $('#tu').textContent = `Tu su: ${h.filter(p => p.connected).map(p => p.name).join(', ') || 'još niko'} (${h.filter(p => p.connected).length} od ${h.length}).`; }
  if (vakat.locked && !lock && !room) { vakat.locked = null; loadVakat(); }
}
async function notify(title, body = '') { if (!('Notification' in window) || Notification.permission !== 'granted') return; try { const r = await navigator.serviceWorker.getRegistration(); if (r) r.showNotification(title, { body, tag: 'namaz', lang: 'bs' }); else new Notification(title, { body, tag: 'namaz' }); } catch {} }
const registerSw = () => { if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {}); };

// ---------- ekran ----------
// Ekran se ne gasi dok je igra otvorena i vidljiva. Preglednici to daju samo preko HTTPS-a ili na localhostu.
let budan = null, trazi = false, ekranGreska = '';
const ekranStanje = () => (!isSecureContext ? 'Ne. Ova adresa nije HTTPS, pa preglednik to ne dozvoljava.' : !navigator.wakeLock ? 'Ne. Ovaj preglednik to ne podržava.' : budan && !budan.released ? 'Da, dok je igra otvorena.' : `Ne. Telefon je odbio, najčešće zbog štednje baterije.${ekranGreska ? ` (${ekranGreska})` : ''}`);
const pisiEkran = () => { const e = $('#ekran'); if (e) e.textContent = ekranStanje(); };
async function drziEkran() {
  if (!navigator.wakeLock || document.hidden || trazi || (budan && !budan.released)) return;
  trazi = true;
  try { budan = await navigator.wakeLock.request('screen'); ekranGreska = ''; budan.addEventListener('release', () => { pisiEkran(); setTimeout(drziEkran, 500); }); } catch (e) { ekranGreska = e.name; }
  trazi = false; pisiEkran();
}
document.addEventListener('visibilitychange', drziEkran); document.addEventListener('click', drziEkran); setInterval(drziEkran, 5000); drziEkran(); // telefon može odbiti ili prekinuti, zato se traži ponovo

// ---------- film ----------
function openFilm(o, from = 0) {
  closeFilm(); if (!$('#vakat').hidden) return;
  const k = $('#kino'), cap = $('#kadar'); k.hidden = false; k.classList.toggle('finale', !!o.finale); cap.innerHTML = ''; let step = -1;
  const show = (n, h) => { if (n > step) { step = n; cap.innerHTML = h; } }, first = `<p>${esc(o.label)}</p><b>${esc(o.sub)}</b>`, last = `<h1>${esc(o.title)}</h1><p>${esc(o.end)}</p>`;
  if (calm) { show(2, last); film = { stop() {} }; film.timer = setTimeout(closeFilm, Math.max(500, (o.dur - from) * 1000)); return; }
  film = new Film(k.querySelector('canvas'), { ...o, onFrame: (shot, q) => { if (shot === 0 && q > .12) show(0, first); if (shot === 1) show(1, ''); if (shot === 2 && q > .36) show(2, last); } }, from, closeFilm);
}
function closeFilm() { if (film) { film.stop(); clearTimeout(film.timer); film = null; } $('#kino').hidden = true; }
const look = id => { const p = id && player(id); return p ? { c: E[p.empire].color, m: MOTIF[E[p.empire].motif] } : { c: '#8FA9AE', m: '' }; };
function battleFilm(b, from) { const w = player(b.winner), A = look(b.winner), D = look(b.from); openFilm({ unit: b.unit, col: A.c, motif: A.m, col2: D.c, motif2: D.m, seed: b.region + S.round, dur: b.dur, label: `${U[b.unit].name}, ${E[w.empire].name}`, sub: `Meta: ${R[b.region].name}`, title: b.capital ? 'Prijestolnica je pala' : `${R[b.region].name} je osvojen teren`, end: `${w.name} preuzima: ${R[b.region].name}` }, from); }
function finaleFilm(from) { const f = S.finale, w = player(f.p), A = look(f.p), D = look(f.victim); openFilm({ unit: f.unit, col: A.c, motif: A.m, col2: D.c, motif2: D.m, seed: 'kraj' + f.region, finale: true, dur: (phaseLen / 1000) - .3, label: 'Završni udarac', sub: `${U[f.unit].name}, ${E[w.empire].name}`, title: `${f.team === null ? w.name : setup.teams[f.team]} vlada svijetom`, end: f.dominated ? 'Nadmoć na karti je potpuna' : `${E[w.empire].name}: ${E[w.empire].motto}` }, from); }

// ---------- crtanje ----------
function render() {
  if (!setup) return;
  const ph = S ? S.phase : 'home', live = S && ph !== 'lobby';
  document.body.className = (S ? (live ? 'game ph-' + ph : 'room') : 'home') + ((ph === 'question' || ph === 'answer') && !inMapQ() ? ' nomap' : '');
  $('#top').hidden = !S; $('#zoom').hidden = !live;
  if (S) {
    const mins = Math.ceil((S.gameLeft || 0) / 60000), me = meP();
    $('#phase').innerHTML = `${TITLES[ph]}<small>${!live ? `Soba ${S.room.code}` : ph === 'end' || ph === 'finale' ? E[player(S.result.ranking[0].id).empire].name : S.final ? 'Posljednja runda, drugi napad bez doplate' : `Runda ${S.round}, još oko ${mins} min`}</small>`;
    $('#gold').innerHTML = !live ? '' : me ? coin(me.gold) : '<span class="hint">gledaš</span>';
  }
  paintMap();
  // Pitanje se ne crta ponovo dok igrač odgovara, da polje i klizač ne izgube fokus.
  const q = S && S.question, key = ph === 'question' ? `q${S.round}${sent}${q.clues ? q.clues.length : ''}${q.type === 'number' || q.type === 'type' || q.type === 'map' ? '' : JSON.stringify(draft)}` : ph === 'battle' ? `b${S.round}.${shownBattles()}.${JSON.stringify(S.players.map(p => p.connected))}` : '';
  if (!key || key !== panelKey) {
    const p = $('#panel'), y = p.scrollTop, f = document.activeElement, had = f && ['name', 'kod'].includes(f.id) ? f.id : '', sel = had ? f.selectionStart : 0, kod = $('#kod') ? $('#kod').value : '', cats = !!p.querySelector('details.cats[open]'), act = f && p.contains(f) && f.dataset ? Object.entries(f.dataset)[0] : null;
    p.innerHTML = panels[ph]();
    p.scrollTop = ph === lastPhase ? y : 0;
    if (kod && $('#kod')) $('#kod').value = kod;
    if (had && $('#' + had)) { $('#' + had).focus(); $('#' + had).setSelectionRange(sel, sel); }
    else if (act) { const b = p.querySelector(`[data-${act[0]}="${CSS.escape(act[1])}"]`); if (b) b.focus({ preventScroll: true }); }
    if (cats && p.querySelector('details.cats')) p.querySelector('details.cats').open = true;
    if (ph === 'question' && q.type === 'type' && !sent && S.me && matchMedia('(min-width: 900px)').matches && $('#write')) $('#write').focus();
  }
  panelKey = key; lastPhase = ph;
  const w = $('#waiting'); if (w) { const n = S.players.filter(p => p.done).length; w.textContent = `Odgovorilo ${n} od ${S.players.length}.`; }
}
function onState(s) {
  if (s.phase === 'battle' && S && S.phase === 'answer') before = { land: S.land, caps: S.players.map(p => p.capital) }; else if (s.phase !== 'battle') before = null;
  const first = !S, same = S && S.phase === s.phase && S.round === s.round, fresh = !same || (s.phase === 'question' && S.question.text + JSON.stringify(S.question.options || S.question.items || '') !== s.question.text + JSON.stringify(s.question.options || s.question.items || ''));
  S = s; deadline = s.left === null ? 0 : Date.now() + s.left;
  if (fresh) {
    phaseLen = Math.max(1, s.left || 1); panelKey = ''; started = 0; if (s.phase !== 'battle' || first) closeFilm();
    if (s.phase === 'question') { const a = s.me ? s.me.answered : null; sent = a !== null; draft = s.me ? Pitanja.V[s.question.type].start(s.question, s.question.spy) : null; if (sent) draft = s.question.type === 'match' ? { m: a, sel: -1 } : a; if (s.question.type === 'map') Karta.world(); }
    if (s.phase === 'orders') { tool = 'pjesadija'; if (s.me) { const own = s.players.find(p => p.id === s.me.id), mine = Object.keys(s.land).filter(id => s.land[id].owner === s.me.id), near = s.me.reach.pjesadija.filter(id => mine.some(m => R[m].adj.includes(id) && Math.abs(R[m].x - R[id].x) < 700)); own && Karta.wide() ? Karta.world() : Karta.focus([...mine, ...near].slice(0, 14)); } else Karta.world(); }
    if (s.phase === 'reveal') { const ids = s.arrows.filter(a => !s.me || a.p === s.me.id || s.land[a.to].owner === s.me.id).flatMap(a => [a.to, a.from].filter(Boolean)); ids.length && !Karta.wide() ? Karta.focus(ids) : Karta.world(); }
    if (s.phase === 'lobby') Karta.world(); if (s.phase === 'battle') started = s.battles.filter(b => (s.battleLen * 1000 - s.left) > (b.at + b.dur * .9) * 1000).length;
    scrollTo(0, 0);
    if (!first) { if (s.phase === 'answer' && s.me) { const ok = player(s.me.id).answer.right; Zvuk.play(ok ? 'tacno' : 'netacno'); if (navigator.vibrate && !ok) try { navigator.vibrate(120); } catch {} } else if (s.phase !== 'battle' && s.phase !== 'finale') Zvuk.play('faza'); }
    if (s.phase === 'finale' && !s.namaz.locked && !s.namaz.waiting) finaleFilm(Math.max(0, 12 - s.left / 1000 - .3));
  }
  setVakat(s.namaz); render();
}
function tickBattle() { // pokreće animacije bitaka po rasporedu sa servera
  const t = elapsed() / 1000;
  while (started < S.battles.length && t >= S.battles[started].at) {
    const b = S.battles[started++], off = Math.max(0, t - b.at), win = b.result !== 'held';
    if (b.cine) { battleFilm(b, off); continue; }
    if (calm) continue;
    if (!Karta.wide()) Karta.focus([b.region, ...b.attackers.map(a => a.from).filter(Boolean)]);
    b.attackers.forEach((a, i) => setTimeout(() => Karta.attack(a.from, b.region, a.unit, colorOf(a.p), { dur: Math.max(300, (b.dur * IMPACT - off) * 1000 - i * 90), win: win && a.p === b.winner, quiet: i > 0 }), i * 90));
  }
  const n = shownBattles(); if (n !== tickBattle.n) { tickBattle.n = n; render(); }
}
async function lock() {
  if (sent || !S || !S.me || S.phase !== 'question') return;
  const v = Pitanja.V[S.question.type], value = v.value(draft); if (value === null || value === undefined) return;
  sent = true; Zvuk.play('zakljucaj'); render();
  if (!await act('answer', { value }) && S && S.phase === 'question') { sent = false; panelKey = ''; render(); }
}
setInterval(() => {
  const timed = S && (S.phase === 'orders' || S.phase === 'question'), stop = !S || !deadline || (vakat && (vakat.locked || vakat.waiting));
  if (stop) { $('#clock').textContent = ''; $('#timer i').style.transform = 'scaleX(0)'; return; }
  const left = Math.max(0, deadline - Date.now()), sec = Math.ceil(left / 1000);
  $('#clock').textContent = timed ? sec : ''; $('#timer i').style.transform = `scaleX(${Math.min(1, left / phaseLen)})`;
  $('#timer').classList.toggle('hurry', timed && sec <= 5); $('#clock').classList.toggle('hurry', timed && sec <= 5);
  if (timed && sec <= 5 && sec > 0 && sec !== lastTick) Zvuk.play('tik'); lastTick = sec;
  if (S.phase === 'question' && left < 700 && !sent && S.me && Pitanja.partial(S.question, draft)) lock();
  if (S.phase === 'battle') tickBattle();
}, 100);
setInterval(paintVakat, 1000);

// ---------- dodiri ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (b.id === 'mute') { Zvuk.toggle(); return paintMute(); }
  if (b.id === 'help') return openRules();
  if (b.id === 'preskoci') return closeFilm();
  if (d.close) return $('#uputstvo').close();
  if (d.zoom) return d.zoom === 'all' ? Karta.world() : Karta.zoom(d.zoom === 'in' ? .7 : 1.4);
  if (S && S.phase === 'question' && S.me && !sent) { const r = Pitanja.tap(S.question, draft, d); if (r) { draft = r.draft; if (r.lock) return lock(); Zvuk.play('klik'); return render(); } }
  if (d.step) { const s = $('#slide'); s.value = Number(s.value) + Number(d.step); draft = Number(s.value); $('#num').textContent = draft; return; }
  if (d.tool) { tool = d.tool; Zvuk.play('klik'); return render(); }
  if (d.region) return tapRegion(d.region);
  if (d.drop) return sendOrders({ ...S.me.orders, targets: S.me.orders.targets.filter(t => t.to !== d.drop) });
  if (d.nobuild) return sendOrders({ ...S.me.orders, [d.nobuild]: null });
  if (d.emp) act('empire', { id: d.emp }); if (d.kick) act('kick', { id: d.kick }); if (d.mode) act('mode', { id: d.mode }); if (d.theme) act('theme', { id: d.theme }); if (d.cat) act('cat', { theme: d.of, id: d.cat });
  if (d.team) act('team', { id: d.team }); if (d.min) act('minutes', { value: Number(d.min) }); if (d.react) act('react', { emoji: d.react }); if (d.room) enter(d.room);
  const A = {
    help: openRules, ready: () => sendOrders(S.me.orders, true), lock, izlaz: () => { act('leave'); leave(); }, sve: () => act('themes', { all: true }), jedna: () => act('themes', { all: false }),
    quick: () => make('quick'), create: () => make('create'), resume: () => act('resume'),
    podijeli: async () => { const l = `${url}/?soba=${S.room.code}`; try { if (navigator.share && /Mobi/.test(navigator.userAgent)) await navigator.share({ title: 'Svjetska osvajanja', url: l }); else { await navigator.clipboard.writeText(l); toast('Link je kopiran.'); } } catch { toast(l); } },
    notify: async () => { const p = await Notification.requestPermission(); if (p === 'granted') { registerSw(); toast('Obavijesti su uključene.'); } panelKey = ''; render(); },
  };
  if (d.act) (A[d.act] || (() => act(d.act)))();
});
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('targets')) targetsOpen = e.target.open; }, true);
document.addEventListener('input', e => {
  if (e.target.id === 'slide') { draft = Number(e.target.value); $('#num').textContent = draft; }
  if (e.target.id === 'write') { draft = e.target.value; $('#lock').disabled = !draft.trim(); }
  if (e.target.id === 'name') store.set('so-ime', e.target.value);
});
document.addEventListener('change', e => {
  if (e.target.id === 'grad') { myCity = Number(e.target.value); store.set('so-grad', myCity); loadVakat(); }
  if (e.target.id === 'grad-soba') { myCity = Number(e.target.value); store.set('so-grad', myCity); act('city', { value: myCity }); }
  if (e.target.id === 'javna') openRoom = e.target.checked;
  if (e.target.id === 'javna-soba') act('open', { value: e.target.checked });
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'write' && !$('#lock').disabled) lock(); if (e.key === 'Escape') closeFilm(); });
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'join') { const c = $('#kod').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) return toast('Kod sobe ima četiri slova.'); enter(c); }
  if (e.target.id === 'enter') act('join', { name: $('#name').value });
});
const paintMute = () => { $('#mute').textContent = Zvuk.muted ? '🔇' : '🔊'; $('#mute').setAttribute('aria-label', Zvuk.muted ? 'Uključi zvuk' : 'Isključi zvuk'); };

// ---------- veza ----------
function needName() { const n = ($('#name') || {}).value || ''; if (n.trim()) return n; toast('Prvo upiši ime.'); if ($('#name')) $('#name').focus(); return ''; }
async function make(type) { const name = needName(); if (!name) return; const r = await act(type, { city: myCity, open: openRoom }); if (r && r.room) enter(r.room, name); }
function enter(code, name = ($('#name') || {}).value || '') {
  room = code; const u = new URL(location.href); u.searchParams.set('soba', code); history.replaceState(null, '', u);
  autoJoin = name.trim(); connect();
}
let autoJoin = '';
function leave(msg) { if (es) es.close(); es = null; room = null; S = null; panelKey = ''; lastPhase = ''; closeFilm(); const u = new URL(location.href); u.searchParams.delete('soba'); history.replaceState(null, '', u); $('#offline').hidden = true; vakat = null; if (msg) toast(msg); loadVakat(); loadRooms(); Karta.world(); render(); }
async function loadRooms() { if (room || document.hidden) return; try { const r = await (await fetch('/sobe')).json(); if (JSON.stringify(r) !== JSON.stringify(rooms)) { rooms = r; if (!room) render(); } } catch {} }
function connect() {
  if (es) es.close();
  if (!room) return;
  es = new EventSource(`/events?soba=${encodeURIComponent(room)}&t=${token}`);
  es.onmessage = e => { $('#offline').hidden = true; const s = JSON.parse(e.data); onState(s); if (autoJoin && !s.me && s.phase === 'lobby' && !s.namaz.locked) { const n = autoJoin; autoJoin = ''; act('join', { name: n }); } };
  es.addEventListener('gone', e => leave(JSON.parse(e.data)));
  const mine = es; es.onerror = () => { if (es !== mine) return; $('#offline').hidden = false; if (es.readyState === 2) setTimeout(() => es === mine && connect(), 1500); };
  es.addEventListener('react', e => {
    const m = JSON.parse(e.data), p = player(m.p); if (!p) return;
    const el = document.createElement('div'); el.innerHTML = `${esc(m.emoji)}<span>${esc(p.name)}</span>`; el.style.left = 8 + Math.random() * 70 + 'vw';
    $('#floats').append(el); setTimeout(() => el.remove(), 2400);
  });
}
document.addEventListener('visibilitychange', () => { if (document.hidden || !setup) return; if (room) connect(); else { loadVakat(); loadRooms(); } });
setInterval(loadRooms, 6000); setInterval(() => { if (!room) loadVakat(); }, 60000);
setInterval(() => { if (room) fetch('/zdravlje').catch(() => {}); }, 240000); // drži besplatni server budnim dok se igra
(async () => {
  try { setup = await (await fetch('/setup')).json(); url = (await (await fetch('/adresa')).json()).url; } catch { return setTimeout(() => location.reload(), 2500); }
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) url = location.origin;
  setup.empires.forEach(e => { E[e.id] = e; }); setup.units.forEach(u => { U[u.id] = u; }); setup.map.regions.forEach(r => { R[r.id] = r; });
  const g = store.get('so-grad'); myCity = g !== null && setup.cities[Number(g)] ? Number(g) : setup.city;
  Karta.init(setup.map, setup.empires); Karta.tap = tapMap; let raf = 0; Karta.labels = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paintLabels(); }); };
  demoMap(); paintMute(); if ('Notification' in window && Notification.permission === 'granted') registerSw();
  if (room) connect(); else { render(); loadVakat(); loadRooms(); }
})();
