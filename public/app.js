'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const coin = n => `<span class="coin">${n} ${ic('coin')}</span>`;
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? few : many);

// Dodatak #2, #3... u adresi daje zasebnog igrača u istom pregledniku (za probu).
const KEY = 'bo-token' + location.hash;
let token = null;
try { token = localStorage.getItem(KEY); } catch {}
if (!token) {
  token = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { localStorage.setItem(KEY, token); } catch {}
}
let setup, S = null, deadline = 0, phaseLen = 1, E = {}, R = {}, lastPhase = '', panelKey = '', draft = null, sent = false, lastTick = 0;

async function act(type, data = {}) {
  try {
    const r = await (await fetch('/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, type, ...data }) })).json();
    if (r.error) toast(r.error);
    return !r.error;
  } catch { toast('Server ne odgovara. Provjeri wifi.'); return false; }
}
let toastT;
function toast(t) { $('#toast').textContent = t; $('#toast').classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('show'), 2800); }

// ---------- zvuk ----------
let ac, muted = false;
const unlock = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch {} };
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);
function note(f, at = 0, len = .15, type = 'triangle', vol = .2, to) {
  if (!ac || muted || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const drum = at => note(150, at, .3, 'sine', .6, 45);
const sfx = {
  orders: () => { note(294, 0, .2); note(440, .15, .3); }, reveal: () => [0, .25, .5, .62, .75].forEach(drum), question: () => { note(523, 0, .12); note(659, .1, .12); note(784, .2, .25); },
  good: () => { note(659, 0, .14); note(988, .12, .35); }, bad: () => note(180, 0, .4, 'sawtooth', .1, 90), tick: () => note(1100, 0, .05, 'square', .05),
  hit: () => { drum(0); drum(.12); }, take: () => { drum(0); note(392, .1, .2, 'sawtooth', .08); note(523, .25, .35, 'sawtooth', .08); },
  end: () => [392, 523, 659, 784, 1047].forEach((f, i) => note(f, i * .16, .5, 'sawtooth', .08)),
};

// ---------- ćilim: svako carstvo ima svoj uzorak ----------
const MOTIF = {
  zub: 'M0 12L10 2 20 12 30 2 40 12V20L30 10 20 20 10 10 0 20ZM0 32L10 22 20 32 30 22 40 32V40L30 30 20 40 10 30 0 40Z',
  krst: 'M16 6h8v10h10v8H24v10h-8V24H6v-8h10ZM0 0h5v5H0ZM35 0h5v5h-5ZM0 35h5v5H0ZM35 35h5v5h-5Z',
  stepenice: 'M0 0h10v10h10v10h10v10h10v10H30V30H20V20H10V10H0ZM30 0h10v10H30ZM0 30h10v10H0Z',
  val: 'M0 6h10v8h10V6h10v8h10v6H24v-8h-8v8H0ZM0 26h10v8h10v-8h10v8h10v6H24v-8h-8v8H0Z',
  romb: 'M20 2L38 20 20 38 2 20ZM20 12L12 20 20 28 28 20Z',
  ruza: 'M20 3l5 8 9-5-5 9 8 5-8 5 5 9-9-5-5 8-5-8-9 5 5-9-8-5 8-5-5-9 9 5Z',
  ljiljan: 'M20 3l5 9-3 9h5l2-6 6 3-3 8h-8v3h5v4H11v-4h5v-3H8l-3-8 6-3 2 6h5l-3-9Z',
  sunce: 'M17 0h6v9h-6ZM17 31h6v9h-6ZM0 17h9v6H0ZM31 17h9v6h-9ZM20 11l9 9-9 9-9-9Z',
};
const patterns = () => setup.empires.map(e => `<pattern id="k-${e.id}" width="40" height="40" patternUnits="userSpaceOnUse"><path fill="${e.color}" d="M0 0h41v41H0z"/><path d="${MOTIF[e.motif]}" fill-rule="evenodd" fill="#161226" opacity=".17"/></pattern>`).join('');
const swatch = (e, w = 160, h = 46) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h${w}v${h}H0z" fill="${e ? `url(#k-${e})` : '#6C75A3'}"/></svg>`;
const band = cls => `<svg class="${cls}" width="100%" aria-hidden="true"><rect width="100%" height="100%" fill="url(#k-band)"/></svg>`;

// ---------- mapa ----------
const player = id => S.players.find(p => p.id === id);
const colorOf = id => (player(id) && E[player(id).empire] ? E[player(id).empire].color : '#949BC0');
const fillOf = id => (id && player(id) ? `url(#k-${player(id).empire})` : '#949BC0');
function initMap() {
  const m = setup.map;
  const svg = $('#map');
  svg.setAttribute('viewBox', `0 0 ${m.w} ${m.h}`);
  // Uzorci žive u uvijek prikazanom SVG-u: preglednik ne crta uzorke iz skrivenog elementa.
  $('#defs').innerHTML = `${patterns()}<pattern id="k-band" width="40" height="34" patternUnits="userSpaceOnUse"><path fill="#B3243B" d="M0 0h40v34H0z"/><path fill="#F2BE22" d="M0 0h40v3H0zM0 31h40v3H0z"/><path fill="#F2EBDD" d="M16 5h8v4h4v4h4v8h-4v4h-4v4h-8v-4h-4v-4H8v-8h4V9h4z"/><path fill="#1E2754" d="M18 11h4v4h4v4h-4v4h-4v-4h-4v-4h4z"/><path fill="#F2BE22" d="M0 13h4v8H0zM36 13h4v8h-4z"/></pattern><clipPath id="land"><path d="${m.land}"/></clipPath>`;
  svg.innerHTML = `
    <path class="back" d="${m.back}"/>
    ${m.sea.map(([a, b]) => `<path class="sea" d="M${R[a].x} ${R[a].y}L${R[b].x} ${R[b].y}"/>`).join('')}
    <g clip-path="url(#land)" id="cells">${m.regions.map(r => `<path class="cell" data-c="${r.id}" d="${r.path}"/>`).join('')}</g>
    <path class="shore" d="${m.land}"/><g id="over" clip-path="url(#land)"></g>
    <g id="labels"></g><g id="top-layer"></g>
    <g id="hits">${m.regions.map(r => `<path class="hit" data-r="${r.id}" d="${r.path}"><title>${r.name}</title></path>`).join('')}</g>`;
  svg.addEventListener('click', e => {
    if (S.phase === 'orders' && e.target.dataset.r) return tapRegion(e.target.dataset.r);
    if (S.phase === 'question' && S.question.type === 'map' && S.me && !sent) {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      draft = { x: Math.max(0, Math.min(m.w, p.x)), y: Math.max(0, Math.min(m.h, p.y)) };
      paintMap(); const b = $('#lock'); if (b) b.disabled = false;
    }
  });
}
function battleStep() { // koliko je bitaka već prikazano
  const n = S.battles.length; if (S.phase !== 'battle') return 0;
  const total = S.battleLen * 1000, per = (total - 1500) / Math.max(1, n);
  return Math.max(0, Math.min(n, Math.floor((total - (deadline - Date.now())) / per + .55)));
}
const pin = (x, y, color, label = '') => `<g transform="translate(${x} ${y})"><path d="M0 0L-15 -30A19 19 0 1 1 15 -30Z" fill="${color}" stroke="#161226" stroke-width="4"/>${label ? `<text class="name" y="-62">${esc(label)}</text>` : ''}</g>`;
function paintMap() {
  if (!S || S.phase === 'lobby') return;
  const q = S.question, geo = q && q.type === 'map' && (S.phase === 'question' || S.phase === 'answer');
  const step = battleStep(), pending = {}, old = S.phase === 'battle' && step < S.battles.length && before; // krune i tvrđave ne smiju odati ishod
  if (S.phase === 'battle') S.battles.slice(step).forEach(b => { pending[b.region] = b; });
  $('#map').classList.toggle('blind', !!geo);
  const ordering = S.phase === 'orders' && S.me && !S.me.ready, reach = new Set(ordering ? S.me.reachable : []);
  document.querySelectorAll('.cell').forEach(c => {
    const id = c.dataset.c, owner = pending[id] ? pending[id].from : S.land[id].owner;
    c.style.fill = geo ? '#949BC0' : fillOf(owner);
    c.style.stroke = geo ? '#949BC0' : '';
    c.classList.toggle('dimmed', ordering && !reach.has(id) && owner !== S.me.id);
  });
  $('#hits').style.display = geo ? 'none' : '';
  document.querySelectorAll('.hit').forEach(h => { h.style.cursor = ordering && (reach.has(h.dataset.r) || S.land[h.dataset.r].owner === S.me.id) ? 'pointer' : ''; });
  $('#labels').innerHTML = geo ? '' : setup.map.regions.map(r => {
    const l = old ? before.land[r.id] : S.land[r.id], v = S.values[r.id], cap = (old ? before.caps : S.players.map(p => p.capital)).includes(r.id), marks = [];
    if (v > 1) marks.push(`<circle r="14" fill="${l.bonus ? '#F2BE22' : '#fff'}" stroke="#161226" stroke-width="3"/><text class="val" y="7">${v}</text>`);
    if (S.hill === r.id) marks.push(`<circle r="19" fill="#B3243B" stroke="#fff" stroke-width="3"/><use href="#i-crown" x="-13" y="-14" width="26" height="26" fill="#fff"/>`);
    if (cap) marks.push(`<use href="#i-crown" x="-17" y="-18" width="34" height="34" fill="#F2BE22" stroke="#161226" stroke-width="2"/>`);
    if (l.fort) marks.push(`<use href="#i-fort" x="-14" y="-14" width="28" height="28" fill="#fff" stroke="#161226" stroke-width="2"/>`);
    return `<text class="name" x="${r.x}" y="${r.y + 5}">${r.name}</text><g class="badge">${marks.map((g, i) => `<g transform="translate(${r.x + (i - (marks.length - 1) / 2) * 34} ${r.y + 30})">${g}</g>`).join('')}</g>`;
  }).join('');
  const ring = (id, c) => `<path class="ring ${c}" d="${R[id].path}"/>`;
  let over = '', top = '';
  if (S.phase === 'orders' && S.me) { over += S.me.orders.targets.map(t => ring(t, 'pick')).join(''); if (S.me.orders.fort) over += ring(S.me.orders.fort, 'fort'); }
  if (S.phase === 'orders' && S.me) over += S.me.allies.flatMap(a => a.targets.map(t => ring(t, 'ally'))).join('');
  if (S.hill && !geo && S.phase === 'orders') over = ring(S.hill, 'hill') + over; // ispod oznake napada
  if (S.phase === 'orders' && S.event && S.event.region) over += ring(S.event.region, '');
  if (S.phase === 'reveal') top = S.arrows.map((a, i) => {
    const t = R[a.to], f = a.from ? R[a.from] : { x: t.x, y: t.y - 160 }, mx = (f.x + t.x) / 2 + (t.y - f.y) * .2, my = (f.y + t.y) / 2 - (t.x - f.x) * .2;
    const an = Math.atan2(t.y - my, t.x - mx) * 180 / Math.PI, d = `M${f.x} ${f.y}Q${mx} ${my} ${t.x} ${t.y}`, dl = `style="animation-delay:${i * .12}s"`;
    return `<path class="arrowbg" pathLength="1" d="${d}" ${dl}/><path class="arrow" pathLength="1" d="${d}" stroke="${colorOf(a.p)}" ${dl}/><path d="M18 0L-14 -20V20Z" transform="translate(${t.x} ${t.y}) rotate(${an})" fill="${colorOf(a.p)}" stroke="#161226" stroke-width="4"/>`;
  }).join('');
  if (S.phase === 'battle' && step) { const b = S.battles[step - 1]; over += `<path class="flash" d="${R[b.region].path}"/>` + ring(b.region, b.result === 'captured' ? '' : 'fort'); }
  if (geo) {
    if (S.phase === 'question') {
      if (q.spy) top += `<circle cx="${q.spy.x}" cy="${q.spy.y}" r="${q.spy.r}" fill="#F2BE22" opacity=".35"/>`;
      if (draft) top += pin(draft.x, draft.y, '#FF4438');
    } else {
      S.players.forEach(p => { if (p.answer && p.answer.value) { const a = p.answer.value; top += `<path d="M${a.x} ${a.y}L${q.answer.x} ${q.answer.y}" stroke="${colorOf(p.id)}" stroke-width="4" stroke-dasharray="8 8"/>` + pin(a.x, a.y, colorOf(p.id), p.name); } });
      top += `<circle cx="${q.answer.x}" cy="${q.answer.y}" r="13" fill="#fff" stroke="#FF4438" stroke-width="8"/>`;
    }
  }
  $('#over').innerHTML = over; $('#top-layer').innerHTML = top;
}
function tapRegion(id) {
  if (!S.me || S.me.ready) return;
  const o = { targets: [...S.me.orders.targets], fort: S.me.orders.fort, spy: S.me.orders.spy }, r = R[id];
  if (S.land[id].owner === S.me.id) {
    if (S.land[id].fort) return toast(`${r.name} već ima tvrđavu.`);
    o.fort = o.fort === id ? null : id;
  } else if (!S.me.reachable.includes(id)) return toast(`${r.name} je predaleko. Napadaj svoje susjede.`);
  else if (o.targets.includes(id)) o.targets = o.targets.filter(t => t !== id);
  else {
    if (o.targets.length && spend({ ...o, targets: [...o.targets, id].slice(0, 2) }) > player(S.me.id).gold) o.targets = [id]; // nema za drugi napad: zamijeni metu
    else o.targets = [...o.targets, id].slice(-2);
  }
  sendOrders(o);
}
const spend = o => (o.targets.length > 1 ? S.me.cost.second : 0) + (o.fort ? S.me.cost.fort : 0) + (o.spy ? S.me.cost.spy : 0);
const sendOrders = (o, ready) => {
  if (spend(o) > player(S.me.id).gold) return toast('Nemaš dovoljno zlatnika.');
  if (!ready) { S.me.orders = o; render(); }
  act('orders', { ...o, ready });
};

// ---------- ploče ----------
const playerList = () => `<ul class="players">${S.players.map(p => `<li class="${S.me && p.id === S.me.id ? 'me' : ''} ${p.connected ? '' : 'off'}">${swatch(p.empire, 34, 44)}<div><b>${esc(p.name)}</b><small>${p.connected ? `${p.team === null ? '' : setup.teams[p.team] + ', '}${E[p.empire].name}, ${p.regions} ${plural(p.regions, 'pokrajina', 'pokrajine', 'pokrajina')}` : 'veza prekinuta'}</small></div><span>${p.done ? '✓' : ''} ${coin(p.gold)}</span><span class="pts" title="Bodovi">${p.points}</span></li>`).join('')}</ul>`;
const reactions = () => (S.me ? `<div class="react">${setup.reactions.map(r => `<button data-react="${r}" aria-label="Pošalji ${r}">${r}</button>`).join('')}</div>` : '');
const nameOf = (list, id) => list.find(x => x.id === id).name;
const eventBox = () => teamScore() + (S.event ? `<div class="event"><b>${esc(S.event.name)}</b>${esc(S.event.text)}</div>` : '') + (S.hill ? `<div class="event hillbox"><b>${ic('crown')} Kruna je u pokrajini ${R[S.hill].name}</b>Svi je mogu napasti. Ko je drži na kraju runde dobija 3 boda.</div>` : '');
const teamPts = t => S.players.filter(p => p.team === t).reduce((n, p) => n + p.points, 0);
const teamScore = () => (S.mode === 'savezi' ? `<div class="teams">${setup.teams.map((n, t) => `<div class="${S.me && player(S.me.id).team === t ? 'mine' : ''}"><b>${n}</b><strong>${teamPts(t)}</strong></div>`).join('')}</div>` : '');
// Mod, teme i kategorije: domaćin ih mijenja, ostali ih samo vide.
const settings = host => {
  const dis = host ? '' : 'disabled';
  return `<h2>Mod igre</h2><div class="picks">${setup.modes.map(m => `<button class="pick" data-mode="${m.id}" aria-pressed="${S.mode === m.id}" ${dis}><b>${m.name}</b><small>${m.text}</small></button>`).join('')}</div>
    <h2>Teme pitanja</h2><div class="picks">${setup.themes.map(t => `<button class="pick" data-theme="${t.id}" aria-pressed="${S.themes.includes(t.id)}" ${dis}><b>${t.name}</b><small>${t.text}</small></button>`).join('')}</div>
    ${setup.themes.filter(t => S.themes.includes(t.id) && t.cats.length > 1).map(t => `<div class="row cats" role="group" aria-label="Kategorije: ${t.name}"><b>${t.name}:</b>${t.cats.map(c => `<button class="chip" data-cat="${c.id}" data-of="${t.id}" aria-pressed="${S.cats[t.id].includes(c.id)}" ${dis}>${c.name}</button>`).join('')}</div>`).join('')}
    ${host ? '<p class="hint">Možeš uključiti više tema odjednom, pa se smjenjuju.</p>' : ''}`;
};

const panels = {
  lobby() {
    const me = S.me && player(S.me.id), host = me && S.host === me.id, all = S.players.length > 1 && S.players.every(p => p.empire);
    const seats = S.players.map(p => `<li class="${me && p.id === me.id ? 'me' : ''}">${swatch(p.empire, 34, 44)}<div><b>${esc(p.name)}</b><small>${p.empire ? E[p.empire].name : 'bira carstvo…'}</small></div>${p.team === null ? `<span>${p.id === S.host ? 'domaćin' : ''}</span>` : `<button class="chip" data-team="${p.id}" ${host || (me && p.id === me.id) ? '' : 'disabled'} aria-label="${setup.teams[p.team]}, prebaci u drugi savez">${setup.teams[p.team]} ⇄</button>`}${host && p.id !== me.id ? `<button class="plain" data-kick="${p.id}" aria-label="Ukloni ${esc(p.name)}">✕</button>` : '<span></span>'}</li>`).join('');
    return `<div class="lobby" style="display:grid;gap:18px">${band('band')}
      <h1>Balkanska osvajanja</h1>
      ${me ? '' : `<p>Izaberi carstvo, napadaj susjede i pobijedi ih znanjem. Za 2 do 6 igrača.</p>
      <form class="join" id="join"><input id="name" maxlength="14" placeholder="Tvoje ime" aria-label="Tvoje ime" autocomplete="off" value="${esc(savedName())}"><button class="big">Uđi u igru</button></form>`}
      ${me ? `<h2>${me.empire ? 'Tvoje carstvo' : 'Izaberi carstvo'}</h2><div class="emps">${setup.empires.map(e => {
        const o = S.players.find(p => p.empire === e.id), mine = o === me, taken = o && !mine && !o.bot;
        return `<button class="emp ${taken ? 'taken' : ''}" data-emp="${e.id}" aria-pressed="${mine}" ${taken ? 'disabled' : ''}>${swatch(e.id)}<div><b>${e.name}</b><small>${o && !mine ? esc(o.name) : e.ruler}</small><em>${e.power}</em><small>${e.text}</small></div></button>`;
      }).join('')}</div>` : ''}
      ${S.players.length ? `<h2>Za stolom</h2><ul class="players">${seats}</ul>` : ''}
      ${me ? settings(host) : ''}
      ${host ? `<div class="row"><button class="btn" data-act="bot" ${S.players.length > 5 ? 'disabled' : ''}>Dodaj bota</button></div>
        <div class="row" role="group" aria-label="Trajanje partije">${[10, 15, 20].map(m => `<button class="btn" data-min="${m}" aria-pressed="${S.minutes === m}">Do ${m} min</button>`).join('')}</div>
        <button class="big" data-act="start" ${all ? '' : 'disabled'}>${all ? 'Započni osvajanje' : S.players.length < 2 ? 'Čekamo još igrača' : 'Neko još bira carstvo'}</button>` : me ? `<p class="hint">Partiju do ${S.minutes} minuta pokreće ${esc((player(S.host) || {}).name || 'domaćin')}.</p>` : ''}
      <div class="invite"><img src="/qr.svg" alt="QR kod za ulazak"><div><b>${esc(setup.url.replace('http://', ''))}</b><span class="hint">Skeniraj kod ili upiši adresu na istom wifiju. Na TV-u samo otvori stranicu i gledaj.</span></div></div>
      <details><summary>Kako se igra</summary><ul>
        <li>Svi igraju istovremeno. Svaku rundu tajno biraš koga napadaš.</li>
        <li>Zatim svi dobiju isto pitanje. Tačniji i brži odgovor daje više snage. Domaćin bira teme i kategorije pitanja.</li>
        <li>Snazi se dodaju kockica (do 12) i bonusi. Kad je uključena islamska tema, kockice nema i odlučuje znanje. Napadač osvaja ako je jači od branioca. S netačnim odgovorom napad uvijek propada.</li>
        <li>Zlatnike trošiš na drugi napad (3), tvrđavu +15 (2) ili špijuna koji ti olakša pitanje (2).</li>
        <li>Prijestolnica ima zidine, pa moraš pobijediti dvaput. Vrijedi 2 boda više.</li>
        <li>Ko je napadnut sa više strana slabije se brani. Udružite se protiv vodećeg.</li>
        <li>Ko ostane bez zemlje diže ustanak: napada bilo gdje na mapi, s bonusom.</li>
        <li>Pobjeđuje ko ima najviše bodova na kraju, ili odmah ko uzme pola mape (u Savezima 70 %).</li></ul></details></div>`;
  },
  orders() {
    if (!S.me) return `${eventBox()}<h2>Vladari smišljaju napade</h2>${playerList()}`;
    const o = S.me.orders, p = player(S.me.id), left = p.gold - spend(o), c = S.me.cost, price = n => (n ? coin(n) : '<span class="coin">besplatno</span>');
    if (S.me.ready) return `${eventBox()}<h2>Naredbe su zaključane</h2><p class="hint">Čekamo ostale vladare.</p>${reactions()}${playerList()}`;
    return `${eventBox()}<h2>${p.regions ? 'Dodirni pokrajinu koju napadaš' : 'Nemaš više zemlje. Digni ustanak bilo gdje!'}</h2>
      <div class="orders">
        <div class="${o.targets[0] ? 'on' : ''}">${o.targets[0] ? `Napad: ${R[o.targets[0]].name}` : '<span class="hint">Prvi napad je besplatan</span>'}</div>
        <div class="${o.targets[1] ? 'on' : ''}">${o.targets[1] ? `Napad: ${R[o.targets[1]].name}` : '<span class="hint">Drugi napad</span>'}${price(c.second)}</div>
        <div class="${o.fort ? 'shield' : ''}">${o.fort ? `Tvrđava: ${R[o.fort].name}` : '<span class="hint">Tvrđava: dodirni svoju pokrajinu</span>'}${price(c.fort)}</div>
      </div>
      <button class="btn" data-act="spy" aria-pressed="${o.spy}">${ic('eye')} Špijun: olakšaj mi pitanje ${coin(c.spy)}</button>
      <button class="big" data-act="ready">${o.targets.length ? 'Zaključaj naredbe' : 'Preskoči napad'}</button>
      <p class="hint">Ostaje ti ${coin(left)}</p>${playerList()}`;
  },
  reveal() {
    const fog = S.event && S.event.id === 'magla';
    return `<h2>${fog ? 'Magla je. Ko koga napada?' : S.arrows.length ? 'Vojske kreću!' : 'Niko ne napada'}</h2><div class="orders">${S.arrows.map(a => {
      const own = S.land[a.to].owner;
      return `<div style="box-shadow:inset 6px 0 ${colorOf(a.p)}"><span><b>${esc(player(a.p).name)}</b> napada ${R[a.to].name}</span><span class="hint">${own ? esc(player(own).name) : 'slobodna'}</span></div>`;
    }).join('')}</div>${reactions()}`;
  },
  question() {
    const q = S.question, can = S.me && !sent, spy = q.spy;
    let body = '';
    if (q.type === 'choice') body = `<div class="opts">${q.options.map((o, i) => `<button class="opt ${draft === i ? 'mine' : ''} ${spy && spy.hide.includes(i) ? 'gone' : ''}" data-opt="${i}" ${!can || (spy && spy.hide.includes(i)) ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    if (q.type === 'number') {
      const lo = spy ? spy.min : q.min, hi = spy ? spy.max : q.max;
      if (draft === null && S.me) draft = Math.round((lo + hi) / 2);
      const steps = hi - lo > 1000 ? [-50, -5, 5, 50] : hi - lo > 60 ? [-10, -1, 1, 10] : [-1, 1];
      body = S.me ? `<div class="num-pick"><span id="num">${draft}</span> <small>${esc(q.unit)}</small></div>
        <input type="range" id="slide" min="${lo}" max="${hi}" value="${draft}" aria-label="Tvoja procjena" ${can ? '' : 'disabled'}>
        <div class="row">${steps.map(s => `<button class="btn" data-step="${s}" ${can ? '' : 'disabled'}>${s > 0 ? '+' : '−'}${Math.abs(s)}</button>`).join('')}</div>` : `<p class="hint">Između ${q.min} i ${q.max} ${esc(q.unit)}. Najbliži dobija najviše.</p>`;
    }
    if (q.type === 'map') body = `<p class="hint">${S.me ? 'Dodirni mapu što bliže tom mjestu.' : 'Igrači traže mjesto na mapi.'}</p>`;
    if (q.type === 'order') {
      if (!draft) draft = spy ? [spy.first] : [];
      body = `<p class="hint">Dodiruj odgovore redom, od prvog do posljednjeg.</p><div class="opts">${q.options.map((o, i) => `<button class="opt ${draft.includes(i) ? 'mine' : ''}" data-ord="${i}" ${can ? '' : 'disabled'}><span>${esc(o)}</span><span class="num">${draft.includes(i) ? draft.indexOf(i) + 1 : ''}</span></button>`).join('')}</div>`;
    }
    const ok = q.type === 'number' || (q.type === 'map' && draft) || (q.type === 'order' && draft && draft.length === 4);
    return `<p class="cat">${esc(q.cat)}</p><p class="q">${esc(q.text)}</p>${spy ? `<p class="spy">${ic('eye')} Tvoj špijun je suzio izbor.</p>` : ''}${body}
      ${S.me && q.type !== 'choice' ? `<button class="big" id="lock" data-act="lock" ${can && ok ? '' : 'disabled'}>${sent ? 'Odgovor je poslan' : 'Potvrdi odgovor'}</button>` : ''}<p class="hint" id="waiting"></p>`;
  },
  answer() {
    const q = S.question, me = S.me && player(S.me.id), mine = me && me.answer.value;
    let body = '';
    if (q.type === 'choice') body = `<div class="opts">${q.options.map((o, i) => `<div class="opt ${i === q.answer ? 'right' : i === mine ? 'wrong' : ''}">${esc(o)}</div>`).join('')}</div>`;
    if (q.type === 'number') body = `<div class="num-pick">${q.answer} <small>${esc(q.unit)}</small></div>`;
    if (q.type === 'map') body = `<h2>${esc(q.place)}</h2>`;
    if (q.type === 'order') body = `<div class="orders">${q.answer.map(i => `<div><span>${esc(q.options[i])}</span><b>${esc(q.years[i])}</b></div>`).join('')}</div>`;
    const val = p => (p.answer.value === null ? 'bez odgovora' : q.type === 'number' ? `${p.answer.value}, ${p.answer.info}` : q.type === 'choice' ? (p.answer.right ? 'tačno' : 'netačno') : p.answer.info);
    return `<p class="q">${esc(q.text)}</p>${body}<h2>Snaga za bitku</h2><ul class="scores">${[...S.players].sort((a, b) => b.answer.score - a.answer.score).map(p => `<li><b>${esc(p.name)}</b><div class="track"><i style="width:${p.answer.score}%;background:${colorOf(p.id)}"></i><span>${esc(val(p))}</span></div><strong>${p.answer.score}</strong></li>`).join('')}</ul>`;
  },
  battle() {
    const step = battleStep();
    if (!S.battles.length) return `<h2>Mir na Balkanu. Ovu rundu niko nije napao.</h2>${S.crowned ? `<p>${esc(player(S.crowned).name)} drži krunu i dobija 3 boda.</p>` : ''}${playerList()}`;
    const line = (n, col, x) => `<p><span><i class="dot" style="background:${col}"></i>${esc(n)}<small>${[`znanje ${x.score}`, x.die ? `kockica ${x.die * 2}` : '', ...x.bonus.map(b => `${b[0]} ${b[1] > 0 ? '+' : ''}${b[1]}`)].filter(t => t && (t !== 'znanje 0' || n !== 'Posada')).join(', ')}</small></span><strong>${x.total}</strong></p>`;
    const shown = S.battles.slice(0, step).reverse().map((b, i) => {
      const w = b.winner && player(b.winner), foe = b.from && player(b.from);
      const text = b.result === 'captured' ? `osvaja ${w.name}` : b.result === 'wall' ? 'zidine probijene!' : 'odbranjeno';
      return `<div class="battle ${i ? '' : 'now'}"><h3><span>${R[b.region].name}</span><span style="color:${b.result === 'held' ? 'var(--dim)' : 'var(--saffron)'}">${esc(text)}</span></h3>${b.attackers.map(a => line(player(a.p).name + (a.score ? '' : ' (netačan odgovor)'), colorOf(a.p), a)).join('')}${line(foe ? foe.name : 'Posada', foe ? colorOf(foe.id) : '#949BC0', b.def)}${b.loot ? `<small>${esc(w.name)} pljačka prijestolnicu i uzima ${b.loot} ${plural(b.loot, 'zlatnik', 'zlatnika', 'zlatnika')}.</small>` : ''}</div>`;
    }).join('');
    const hill = S.hill && step === S.battles.length ? `<div class="event hillbox"><b>${ic('crown')} ${S.crowned ? `${esc(player(S.crowned).name)} drži krunu: 3 boda` : 'Krunu niko nije uzeo'}</b></div>` : '';
    return `<h2>${step < S.battles.length ? 'Bitka u toku…' : S.final ? 'Posljednja bitka je gotova' : 'Bitke su gotove'}</h2>${hill}${shown}${reactions()}${step === S.battles.length ? teamScore() + playerList() : ''}`;
  },
  end() {
    const r = S.result, tm = r.teams && r.teams[0], pts = (tm || r.ranking[0]).points, w = player(tm ? r.ranking.find(x => player(x.id).team === tm.team).id : r.ranking[0].id), host = S.me && S.host === S.me.id;
    return `<svg class="crown-band" width="100%" aria-hidden="true"><rect width="100%" height="100%" fill="url(#k-${w.empire})"/></svg>
      <h1 style="font-size:clamp(2.4rem,11vw,3.4rem)">${tm ? `${setup.teams[tm.team]} vladaju` : `${esc(w.name)} vlada`} Balkanom</h1>
      <p>${tm ? S.players.filter(p => p.team === tm.team).map(p => esc(p.name)).join(', ') + ':' : E[w.empire].name} ${r.dominated ? `${tm ? '70 % mape' : 'pola mape'} i trenutna pobjeda` : `pobjeda s ${pts} ${plural(pts, 'bodom', 'boda', 'bodova')}`} nakon ${S.round} ${plural(S.round, 'runde', 'runde', 'rundi')} i ${r.minutes} min.</p>${teamScore()}
      <ul class="players">${r.ranking.map(x => { const p = player(x.id); return `<li class="${S.me && x.id === S.me.id ? 'me' : ''}">${swatch(p.empire, 34, 44)}<div><b>${esc(p.name)}</b><small>osvojeno ${x.won}, odbranjeno ${x.held}, tačno ${x.correct}/${x.answered}</small></div><span></span><span class="pts">${x.points}</span></li>`; }).join('')}</ul>
      ${r.titles.length ? `<div class="orders">${r.titles.map(t => `<div><span><b>${t[0]}</b> <span class="hint">${t[1]}</span></span><b>${esc(player(t[2]).name)}</b></div>`).join('')}</div>` : ''}
      ${reactions()}${host ? '<button class="big" data-act="lobby">Nova partija</button>' : '<p class="hint">Domaćin pokreće novu partiju.</p>'}`;
  },
};
const savedName = () => { const i = $('#name'); if (i) return i.value; try { return localStorage.getItem('bo-name') || ''; } catch { return ''; } };
const TITLES = { orders: 'Tajne naredbe', reveal: 'Otkrivanje', question: 'Pitanje', answer: 'Odgovor', battle: 'Bitke', end: 'Kraj' };

function render() {
  const ph = S.phase, live = ph !== 'lobby';
  document.body.className = (live ? 'game' : 'lobbyview') + ((ph === 'question' || ph === 'answer') && S.question.type !== 'map' ? ' nomap' : '');
  document.body.dataset.theme = S.themes.length === 1 ? S.themes[0] : '';
  $('#top').hidden = !live; $('#mapbox').hidden = !live;
  if (live) {
    const mins = Math.ceil((S.gameLeft || 0) / 60000), me = S.me && player(S.me.id);
    $('#phase').innerHTML = `${TITLES[ph]}<br><small class="hint">${ph === 'end' ? '' : S.final ? 'Posljednja runda, drugi napad je besplatan' : `Runda ${S.round}, još oko ${mins} min`}</small>`;
    $('#gold').innerHTML = me ? coin(me.gold) : '<span class="hint">gledaš</span>';
  }
  paintMap();
  // Pitanje se ne crta ponovo dok igrač odgovara, da klizač ne izgubi fokus.
  const key = ph === 'question' ? `q${S.round}${sent}${JSON.stringify(S.question.type === 'number' ? 0 : draft)}` : '';
  if (!key || key !== panelKey) {
    const p = $('#panel'), y = p.scrollTop, had = document.activeElement && document.activeElement.id === 'name', sel = had ? $('#name').selectionStart : 0, open = p.querySelector('details[open]');
    p.innerHTML = panels[ph]();
    p.scrollTop = ph === lastPhase ? y : 0;
    if (had && $('#name')) { $('#name').focus(); $('#name').setSelectionRange(sel, sel); }
    if (open && p.querySelector('details')) p.querySelector('details').open = true;
  }
  panelKey = key;
  const w = $('#waiting'); if (w) { const n = S.players.filter(p => p.done).length; w.textContent = `Odgovorilo ${n} od ${S.players.length}.`; }
}
let lastStep = 0;
let before = null;
function onState(s) {
  if (s.phase === 'battle' && S && S.phase === 'answer') before = { land: S.land, caps: S.players.map(p => p.capital) };
  else if (s.phase !== 'battle') before = null;
  const fresh = !S || S.phase !== s.phase || S.round !== s.round;
  S = s; deadline = s.left === null ? 0 : Date.now() + s.left;
  if (fresh) {
    phaseLen = Math.max(1, s.left || 1); lastStep = 0; panelKey = '';
    if (s.phase === 'question') { draft = s.me && s.me.answered !== null ? s.me.answered : null; sent = !!(s.me && s.me.answered !== null); }
    scrollTo(0, 0);
    if (s.phase === 'answer' && s.me) { const ok = player(s.me.id).answer.right; ok ? sfx.good() : sfx.bad(); if (navigator.vibrate && !ok) try { navigator.vibrate(120); } catch {} }
    else if (sfx[s.phase]) sfx[s.phase]();
  }
  render(); lastPhase = s.phase;
}
async function lock() {
  if (sent || draft === null || !S.me) return;
  sent = true; render();
  if (!await act('answer', { value: draft }) && S.phase === 'question') { sent = false; render(); }
}
setInterval(() => {
  if (!S || !deadline) { $('#clock').textContent = ''; $('#timer i').style.transform = 'scaleX(0)'; return; }
  const left = Math.max(0, deadline - Date.now()), sec = Math.ceil(left / 1000), timed = S.phase === 'orders' || S.phase === 'question';
  $('#clock').textContent = timed ? sec : '';
  $('#timer i').style.transform = `scaleX(${Math.min(1, left / phaseLen)})`;
  $('#timer').classList.toggle('hurry', timed && sec <= 5);
  if (timed && sec <= 5 && sec > 0 && sec !== lastTick) { sfx.tick(); } lastTick = sec;
  if (S.phase === 'question' && left < 500 && !sent && S.me && draft !== null && (S.question.type !== 'order' || draft.length === 4)) lock();
  if (S.phase === 'battle') { const k = battleStep(); if (k !== lastStep) { lastStep = k; if (k) (S.battles[k - 1].result === 'held' ? sfx.hit : sfx.take)(); render(); } }
}, 100);

$('#panel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.emp) act('empire', { id: d.emp });
  if (d.kick) act('kick', { id: d.kick });
  if (d.mode) act('mode', { id: d.mode });
  if (d.theme) act('theme', { id: d.theme });
  if (d.cat) act('cat', { theme: d.of, id: d.cat });
  if (d.team) act('team', { id: d.team });
  if (d.min) act('minutes', { value: Number(d.min) });
  if (d.react) act('react', { emoji: d.react });
  if (d.opt) { draft = Number(d.opt); lock(); }
  if (d.step) { const s = $('#slide'); s.value = Number(s.value) + Number(d.step); draft = Number(s.value); $('#num').textContent = draft; }
  if (d.ord) { const i = Number(d.ord); draft = draft.includes(i) ? draft.filter(x => x !== i) : [...draft, i]; if (draft.length === 3) draft.push([0, 1, 2, 3].find(x => !draft.includes(x))); render(); }
  if (d.act === 'spy') sendOrders({ ...S.me.orders, spy: !S.me.orders.spy });
  else if (d.act === 'ready') sendOrders(S.me.orders, true);
  else if (d.act === 'lock') lock();
  else if (d.act) act(d.act);
});
$('#panel').addEventListener('input', e => { if (e.target.id === 'slide') { draft = Number(e.target.value); $('#num').textContent = draft; } });
$('#panel').addEventListener('submit', e => { e.preventDefault(); const name = $('#name').value; try { localStorage.setItem('bo-name', name); } catch {} act('join', { name }); });
$('#mute').addEventListener('click', () => { muted = !muted; $('#mute').textContent = muted ? '🔇' : '🔊'; $('#mute').setAttribute('aria-label', muted ? 'Uključi zvuk' : 'Isključi zvuk'); });

let es;
function connect() {
  if (es) es.close();
  es = new EventSource('/events?t=' + token);
  es.onmessage = e => { $('#offline').hidden = true; onState(JSON.parse(e.data)); };
  es.onerror = () => { $('#offline').hidden = false; if (es.readyState === 2) setTimeout(connect, 1500); };
  es.addEventListener('react', e => {
    const m = JSON.parse(e.data), p = player(m.p); if (!p) return;
    const el = document.createElement('div'); el.innerHTML = `${esc(m.emoji)}<span>${esc(p.name)}</span>`; el.style.left = 8 + Math.random() * 70 + 'vw';
    $('#floats').append(el); setTimeout(() => el.remove(), 2400);
  });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && setup) connect(); });
addEventListener('hashchange', () => location.reload());
(async () => {
  try { setup = await (await fetch('/setup')).json(); } catch { return setTimeout(() => location.reload(), 2000); }
  setup.empires.forEach(e => { E[e.id] = e; }); setup.map.regions.forEach(r => { R[r.id] = r; });
  initMap(); connect();
})();
