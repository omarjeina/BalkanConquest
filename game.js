'use strict';
const { map, project } = require('./map');
const EMPIRES = require('./empires');
const THEMES = require('./questions');

const REG = Object.fromEntries(map.regions.map(r => [r.id, r]));
const EMP = Object.fromEntries(EMPIRES.map(e => [e.id, e]));
const MAX_PLAYERS = 6;
const COST = { second: 3, fort: 2, spy: 2 };
const T = { firstOrders: 40, orders: 26, reveal: 4, choice: 15, number: 20, map: 16, order: 24, answer: 6 };
const TYPES = { choice: 3, number: 2, map: 2, order: 1 }; // koliko se često javlja koja vrsta pitanja
// speed: množilac trajanja faza; domination: udio mape za trenutnu pobjedu
const MODES = {
  klasika: { name: 'Klasično', text: 'Svako za sebe. Osvoji što više mape.', speed: 1, domination: .5 },
  blic: { name: 'Blic', text: 'Kraće vrijeme za sve, a drugi napad je uvijek besplatan.', speed: .62, domination: .5 },
  kruna: { name: 'Lov na krunu', text: 'Svake runde kruna padne na drugu pokrajinu. Svi je mogu napasti, a ko je drži na kraju runde dobija 3 boda.', speed: 1, domination: .5 },
  savezi: { name: 'Savezi', text: 'Orlovi protiv Vukova. Saveznici vide naredbe jedni drugih i jači su kad zajedno napadnu isto mjesto.', speed: 1, domination: .7 },
};
const TEAMS = ['Orlovi', 'Vukovi'];
const HILL_POINTS = 3, ALLY_BONUS = 10;
const EVENTS = [
  { id: 'karavan', name: 'Karavan iz Dubrovnika', text: 'Najbolji na pitanju dobija 4 zlatnika.' },
  { id: 'juris', name: 'Opći juriš', text: 'Drugi napad je ove runde besplatan.' },
  { id: 'kuga', name: 'Kuga u gradovima', text: 'Tvrđave i zidine prijestolnica ove runde ne daju odbranu.' },
  { id: 'ustanak', name: 'Ustanak', text: '' },
  { id: 'magla', name: 'Magla nad Balkanom', text: 'Niko neće vidjeti ko koga napada do same bitke.' },
  { id: 'blago', name: 'Pronađeno blago', text: '' },
];
// Isti događaji, drugačija priča u svakoj temi.
const FLAVOR = {
  historija: {},
  it: { karavan: 'Investitor iz Silicijske doline', juris: 'Hakaton', kuga: 'Ranjivost nultog dana', ustanak: 'Pao server', magla: 'Svi su uključili VPN', blago: 'Novi data-centar' },
  islam: { karavan: 'Karavan iz Damaska', juris: 'Brzi glasnici', kuga: 'Velika suša', ustanak: 'Pokrajina se osamostaljuje', magla: 'Pješčana oluja', blago: 'Otvorena nova medresa' },
};
const BOT_NAMES = ['Hajduk Bot', 'Vezir Bot', 'Knez Bot', 'Ban Bot', 'Čelnik Bot', 'Despot Bot'];

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

class Game {
  /** clock: { now(), set(fn, ms) -> id, clear(id) } — zamjenjiv u simulaciji */
  constructor(onChange, clock) {
    this.onChange = onChange;
    this.clock = clock || { now: Date.now, set: setTimeout, clear: clearTimeout };
    this.players = [];
    this.nextId = 1;
    this.minutes = 15;
    this.used = new Set();
    this.mode = 'klasika';
    this.themes = ['historija'];
    this.cats = Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, Object.keys(t.cats)]));
    this.timers = new Set();
    this.toLobby();
  }

  // ---------- pomoćno ----------
  after(sec, fn) { const id = this.clock.set(() => { this.timers.delete(id); fn(); }, sec * 1000); this.timers.add(id); return id; }
  clearTimers() { for (const t of this.timers) this.clock.clear(t); this.timers.clear(); }
  phaseTo(name, sec, next) {
    this.clearTimers();
    this.phase = name;
    this.deadline = sec ? this.clock.now() + sec * 1000 : null;
    this.next = next;
    if (sec) this.after(sec, () => this.advance());
  }
  advance() { const n = this.next; this.next = null; if (n) n(); }
  byToken(t) { return this.players.find(p => p.token === t); }
  byId(id) { return this.players.find(p => p.id === id); }
  owned(p) { return map.regions.filter(r => this.land[r.id].owner === p.id); }
  value(id) { const l = this.land[id]; return REG[id].value + l.bonus + (l.crown ? 2 : 0); }
  landValue(p) { return this.owned(p).reduce((s, r) => s + this.value(r.id), 0); }
  points(p) { return this.landValue(p) + (p.extra || 0); }
  // Strane u partiji: savezi ili pojedinci
  sides() { return this.mode === 'savezi' ? TEAMS.map((name, t) => ({ team: t, members: this.players.filter(p => p.team === t) })) : this.players.map(p => ({ team: null, members: [p] })); }
  allied(a, b) { return this.mode === 'savezi' && a.team === b.team; }
  sec(name) { return Math.round(T[name] * MODES[this.mode].speed); }
  battleSec(n) { return clamp(2.5 + n * 1.7, 4, 14) * (this.mode === 'blic' ? .7 : 1); }
  worstRound() { return this.sec('orders') + this.sec('reveal') + this.sec('order') + this.sec('answer') + this.battleSec(99) + 1; }
  dice() { return !this.themes.includes('islam'); } // islamska tema: odlučuje samo znanje, bez kockice
  hasEvent(id) { return this.event && this.event.id === id; }
  host() { return this.players.find(p => !p.bot && p.connected); }

  // ---------- predvorje ----------
  toLobby() {
    this.clearTimers();
    this.phase = 'lobby'; this.deadline = null; this.round = 0; this.land = {}; this.event = null;
    this.question = null; this.battles = []; this.arrows = []; this.final = false; this.result = null; this.hill = null;
    this.players = this.players.filter(p => p.bot || p.connected);
  }
  join(token, name) {
    name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 14);
    if (!name) return 'Upiši ime.';
    let p = this.byToken(token);
    if (p) { p.name = name; return; }
    if (this.phase !== 'lobby') return 'Partija je u toku. Gledaj dok se ne završi, pa uđi u sljedeću.';
    if (this.players.length >= MAX_PLAYERS) return 'Sva mjesta su popunjena.';
    if (this.players.some(q => q.name.toLowerCase() === name.toLowerCase())) return 'To ime je zauzeto.';
    this.players.push({ id: 'p' + this.nextId++, token, name, empire: null, team: this.smallerTeam(), bot: false, connected: true });
  }
  smallerTeam() { const n = t => this.players.filter(p => p.team === t).length; return n(0) <= n(1) ? 0 : 1; }
  freeEmpires() { return EMPIRES.filter(e => !this.players.some(p => p.empire === e.id)); }
  addBot() {
    if (this.players.length >= MAX_PLAYERS) return 'Sva mjesta su popunjena.';
    const name = BOT_NAMES.find(n => !this.players.some(p => p.name === n));
    if (!name) return 'Nema više botova.';
    this.players.push({ id: 'p' + this.nextId++, token: null, name, empire: pick(this.freeEmpires()).id, team: this.smallerTeam(), bot: true, connected: true, skill: .45 + Math.random() * .25 });
  }

  start() {
    if (this.players.length < 2) return 'Trebaju bar dva igrača. Dodaj bota ako si sam.';
    const undecided = this.players.find(p => !p.empire);
    if (undecided) return `${undecided.name} još bira carstvo.`;
    if (this.mode === 'savezi') {
      const [a, b] = this.sides().map(s => s.members.length);
      if (a !== b) return `Savezi moraju biti jednaki, a sada je ${a} prema ${b}. Prebaci igrača ili dodaj bota.`;
    }
    this.land = Object.fromEntries(map.regions.map(r => [r.id, { owner: null, fort: false, wall: 0, crown: false, bonus: 0 }]));
    for (const p of this.players) {
      Object.assign(p, { gold: 3, extra: 0, capital: EMP[p.empire].capital, spite: false, stats: { correct: 0, answered: 0, won: 0, held: 0, score: 0 } });
      Object.assign(this.land[p.capital], { owner: p.id, wall: 1, crown: true });
    }
    // Svaki igrač naizmjenično dobija dvije najbliže slobodne pokrajine.
    const crowns = new Set(this.players.map(p => p.capital));
    for (const order of [this.players, [...this.players].reverse()]) for (const p of order) {
      const c = REG[p.capital];
      const free = map.regions.filter(r => !this.land[r.id].owner && !crowns.has(r.id) && r.value < 2)
        .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
      if (free[0]) this.land[free[0].id].owner = p.id;
    }
    this.startedAt = this.clock.now();
    this.endsAt = this.startedAt + this.minutes * 60000;
    this.round = 0; this.lastEvents = []; this.lastType = null; this.result = null;
    this.startRound();
  }

  // ---------- 1. naredbe ----------
  startRound() {
    this.round++;
    // Partija nikad ne prelazi zadano vrijeme: posljednja runda počinje dok za nju sigurno ima mjesta.
    this.final = this.endsAt - this.clock.now() < 2 * this.worstRound() * 1000;
    this.question = null; this.battles = []; this.arrows = []; this.event = null;
    if (!this.final && this.round > 2 && this.round % 2) this.rollEvent();
    if (this.mode === 'kruna') {
      const lead = [...this.players].sort((a, b) => this.points(b) - this.points(a))[0];
      const spots = map.regions.filter(r => r.id !== this.hill && !this.players.some(p => p.capital === r.id));
      const fair = spots.filter(r => this.land[r.id].owner !== lead.id);
      this.hill = pick(fair.length ? fair : spots).id;
    }
    for (const p of this.players) {
      const income = 1 + Math.floor(this.owned(p).length / 4) + (p.empire === 'habsburg' ? 1 : 0);
      if (this.round > 1) p.gold = Math.min(12, p.gold + income);
      p.orders = { targets: [], fort: null, spy: false };
      p.ready = false; p.answer = null;
    }
    this.phaseTo('orders', this.sec(this.round === 1 ? 'firstOrders' : 'orders'), () => this.reveal());
    for (const p of this.players) if (p.bot) this.after((3 + Math.random() * 7) * MODES[this.mode].speed, () => { this.botOrders(p); this.setReady(p); this.onChange(); });
    this.onChange();
  }
  rollEvent() {
    const e = { ...pick(EVENTS.filter(x => !this.lastEvents.includes(x.id))) };
    this.lastEvents = [...this.lastEvents, e.id].slice(-3);
    e.name = FLAVOR[pick(this.themes)][e.id] || e.name;
    if (e.id === 'ustanak') {
      const leader = [...this.players].sort((a, b) => this.points(b) - this.points(a))[0];
      const target = pick(this.owned(leader).filter(r => r.id !== leader.capital));
      if (!target) return;
      Object.assign(this.land[target.id], { owner: null, fort: false });
      e.region = target.id;
      e.text = `${target.name} se odmeće. ${leader.name} gubi pokrajinu.`;
    }
    if (e.id === 'blago') {
      const r = pick(map.regions.filter(r => this.land[r.id].bonus === 0 && !this.land[r.id].crown));
      this.land[r.id].bonus = 2;
      e.region = r.id;
      e.text = `${r.name} od sada vrijedi 2 boda više.`;
    }
    this.event = e;
  }
  reachable(p) {
    const mine = this.owned(p).map(r => r.id);
    const legal = id => { const o = this.land[id].owner; return !o || (o !== p.id && !this.allied(p, this.byId(o))); };
    if (!mine.length) return map.regions.map(r => r.id).filter(legal); // ustanici udaraju bilo gdje
    const out = new Set(mine.flatMap(id => REG[id].adj));
    if (p.empire === 'mleci') map.regions.forEach(r => r.coast && out.add(r.id));
    if (this.hill) out.add(this.hill);
    return [...out].filter(legal);
  }
  freeSecond() { return this.final || this.mode === 'blic' || this.hasEvent('juris'); }
  spyCost(p) { return p.empire === 'bugarska' ? 0 : COST.spy; }
  cost(p, o) { return (o.targets.length > 1 && !this.freeSecond() ? COST.second : 0) + (o.fort ? COST.fort : 0) + (o.spy ? this.spyCost(p) : 0); }
  setOrders(p, raw) {
    if (this.phase !== 'orders' || p.ready) return 'Naredbe su već zaključane.';
    const reach = this.reachable(p);
    const o = {
      targets: [...new Set(Array.isArray(raw.targets) ? raw.targets : [])].filter(t => reach.includes(t)).slice(0, 2),
      fort: typeof raw.fort === 'string' && this.land[raw.fort] && this.land[raw.fort].owner === p.id && !this.land[raw.fort].fort ? raw.fort : null,
      spy: !!raw.spy,
    };
    if (this.cost(p, o) > p.gold) return 'Nemaš dovoljno zlatnika.';
    p.orders = o;
  }
  setReady(p) {
    if (this.phase !== 'orders') return;
    p.ready = true;
    if (this.players.every(q => q.ready || !q.connected)) this.advance();
  }
  botOrders(p) {
    if (this.phase !== 'orders') return;
    const mine = this.points(p);
    const rated = this.reachable(p).map(id => {
      const l = this.land[id], foe = l.owner && this.byId(l.owner);
      let s = this.value(id) + Math.random() * 3;
      if (!foe) s += 1.5; else if (this.points(foe) > mine) s += 1.5;
      if (id === this.hill) s += 2.5;
      if (this.players.some(a => a !== p && this.allied(a, p) && a.orders.targets.includes(id))) s += 1;
      if (l.fort) s -= 1; if (foe && foe.capital === id) s -= 1;
      return [s, id];
    }).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const o = { targets: rated.slice(0, 1), fort: null, spy: false };
    if (rated[1] && (this.freeSecond() || (p.gold >= COST.second && Math.random() < .7))) o.targets.push(rated[1]);
    if (p.gold - this.cost(p, o) >= COST.fort && Math.random() < .4) {
      const spot = this.owned(p).filter(r => !this.land[r.id].fort).sort((a, b) => this.value(b.id) - this.value(a.id))[0];
      if (spot) o.fort = spot.id;
    }
    if (p.gold - this.cost(p, o) >= this.spyCost(p) && Math.random() < .5) o.spy = true;
    p.orders = o;
  }

  // ---------- 2. otkrivanje ----------
  reveal() {
    for (const p of this.players) {
      p.gold -= this.cost(p, p.orders);
      if (p.orders.fort) this.land[p.orders.fort].fort = true;
    }
    this.arrows = this.players.flatMap(p => p.orders.targets.map(to => {
      const t = REG[to], from = this.owned(p).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
      return { p: p.id, from: from ? from.id : null, to };
    }));
    this.phaseTo('reveal', this.sec('reveal'), () => this.ask());
    this.onChange();
  }

  // ---------- 3. pitanje ----------
  // Teme se smjenjuju ravnomjerno; pitanje se ne ponavlja dok se sva te vrste ne potroše.
  draw() {
    if (!this.themeQueue || !this.themeQueue.length) this.themeQueue = shuffle(this.themes);
    const theme = this.themeQueue.pop();
    const pool = this.cats[theme].flatMap(k => Object.keys(TYPES).flatMap(type => (THEMES[theme].cats[k][type] || []).map(raw => ({ raw, type, cat: THEMES[theme].cats[k].name }))));
    const types = [...new Set(pool.map(x => x.type))];
    const bag = types.flatMap(t => Array(TYPES[t]).fill(t));
    const type = pick(bag.filter(t => t === 'choice' || t !== this.lastType).length ? bag.filter(t => t === 'choice' || t !== this.lastType) : bag);
    let left = pool.filter(x => x.type === type && !this.used.has(x.raw));
    if (!left.length) { left = pool.filter(x => x.type === type); left.forEach(x => this.used.delete(x.raw)); }
    const x = pick(left);
    this.used.add(x.raw); this.lastType = type;
    return x;
  }
  ask() {
    const { raw, type, cat } = this.draw();
    const q = { type, text: raw.q, cat };
    if (type === 'choice') {
      q.options = shuffle(raw.a); q.answer = q.options.indexOf(raw.a[0]);
      q.spy = { hide: shuffle([0, 1, 2, 3].filter(i => i !== q.answer)).slice(0, 2) };
    } else if (type === 'number') {
      Object.assign(q, { min: raw.min, max: raw.max, unit: raw.unit || '', answer: raw.a, tol: raw.tol });
      const w = Math.round((raw.max - raw.min) / 4), lo = clamp(raw.a - Math.round(Math.random() * w), raw.min, raw.max - w);
      q.spy = { min: lo, max: lo + w };
    } else if (type === 'map') {
      const [x, y] = project(raw.lon, raw.lat);
      Object.assign(q, { answer: { x, y }, place: raw.place });
      const a = Math.random() * 7, d = Math.random() * 75;
      q.spy = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: 110 };
    } else {
      q.options = shuffle(raw.a.map(e => e[0])); q.answer = raw.a.map(e => q.options.indexOf(e[0]));
      q.years = q.options.map(o => raw.a.find(e => e[0] === o)[1]);
      q.spy = { first: q.answer[0] };
    }
    this.question = q;
    this.askedAt = this.clock.now();
    for (const p of this.players) p.answer = null;
    this.phaseTo('question', this.sec(type), () => this.showAnswer());
    for (const p of this.players) if (p.bot) this.after(2 + Math.random() * (this.sec(type) - 5), () => { this.submit(p, this.botAnswer(p, q)); this.onChange(); });
    this.onChange();
  }
  botAnswer(p, q) {
    const good = Math.random() < p.skill + (p.orders.spy ? .25 : 0), off = () => (Math.random() - .5) * 2;
    if (q.type === 'choice') return good ? q.answer : Math.floor(Math.random() * 4);
    if (q.type === 'number') return Math.round(clamp(q.answer + off() * q.tol * (good ? .6 : 2.5), q.min, q.max));
    if (q.type === 'map') return { x: q.answer.x + off() * (good ? 60 : 250), y: q.answer.y + off() * (good ? 60 : 250) };
    return good ? q.answer : shuffle(q.answer);
  }
  submit(p, a) {
    const q = this.question;
    if (this.phase !== 'question' || p.answer) return 'Odgovor je već zaključan.';
    const speed = clamp(1 - (this.clock.now() - this.askedAt) / (this.sec(q.type) * 1000), 0, 1);
    let score = 0, info = '', right = false;
    if (q.type === 'choice') {
      if (!Number.isInteger(a) || a < 0 || a > 3) return 'Neispravan odgovor.';
      right = a === q.answer; score = right ? 60 + 40 * speed : 0;
    } else if (q.type === 'number') {
      if (!Number.isFinite(a)) return 'Neispravan odgovor.';
      const err = Math.abs(a - q.answer);
      score = 94 * Math.exp(-err / q.tol) + 6 * speed; right = err <= q.tol * .5; info = err ? `promašaj za ${err}` : 'tačno u metu';
    } else if (q.type === 'map') {
      if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return 'Neispravan odgovor.';
      a = { x: a.x, y: a.y };
      const km = Math.hypot(a.x - q.answer.x, a.y - q.answer.y) * map.kmPerUnit;
      score = 94 * Math.exp(-Math.max(0, km - 25) / 220) + 6 * speed; right = km < 110; info = `${Math.round(km)} km daleko`;
    } else {
      if (!Array.isArray(a) || a.length !== 4 || [...a].sort().join() !== '0,1,2,3') return 'Neispravan odgovor.';
      let ok = 0;
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (q.answer.indexOf(a[i]) < q.answer.indexOf(a[j])) ok++;
      right = ok === 6; score = right ? 75 + 25 * speed : ok * 11; info = right ? 'sve na mjestu' : `${ok} od 6 parova tačno`;
    }
    p.answer = { value: a, score: score < 12 ? 0 : Math.round(score), right, info };
    if (this.players.every(x => x.answer || !x.connected)) this.after(.6, () => this.phase === 'question' && this.advance());
  }
  showAnswer() {
    for (const p of this.players) {
      if (!p.answer) p.answer = { value: null, score: 0, right: false, info: 'bez odgovora' };
      p.stats.answered++; p.stats.score += p.answer.score; if (p.answer.right) p.stats.correct++;
    }
    const best = Math.max(...this.players.map(p => p.answer.score));
    if (this.hasEvent('karavan') && best > 0) this.players.filter(p => p.answer.score === best).forEach(p => { p.gold = Math.min(12, p.gold + 4); });
    this.phaseTo('answer', this.sec('answer'), () => this.fight());
    this.onChange();
  }

  // ---------- 4. bitke ----------
  fight() {
    const pts = Object.fromEntries(this.players.map(p => [p.id, this.points(p)]));
    const sieges = {};
    this.arrows.forEach(a => { const o = this.land[a.to].owner; if (o) sieges[o] = (sieges[o] || 0) + 1; });
    const die = () => !this.dice() ? 0 : 1 + Math.floor(Math.random() * 6);
    const side = (score, bonus) => { const d = die(), b = bonus.filter(x => x[1]); return { score, die: d, bonus: b, total: score + d * 2 + b.reduce((s, x) => s + x[1], 0) }; };
    const plague = this.hasEvent('kuga');
    this.battles = [...new Set(this.arrows.map(a => a.to))].map(id => {
      const l = this.land[id], foe = l.owner && this.byId(l.owner), isCap = !!foe && foe.capital === id;
      const def = foe
        ? side(foe.answer.score, [['domaći teren', 8], ['tvrđava', l.fort && !plague ? 15 : 0], ['zidine', isCap && l.wall && !plague ? 10 : 0], ['legije', foe.empire === 'rim' ? 7 : 0], ['grčka vatra', foe.empire === 'bizant' ? 7 : 0], ['opsada sa više strana', -10 * (sieges[foe.id] - 1)]])
        : side(0, [['posada', 22 + 8 * (this.value(id) - 1)], ['tvrđava', l.fort && !plague ? 15 : 0]]);
      const attackers = this.arrows.filter(a => a.to === id).map(a => {
        const p = this.byId(a.p);
        return { p: p.id, ...side(p.answer.score, p.answer.score ? [['legije', p.empire === 'rim' ? 7 : 0], ['janjičari', p.empire === 'osmanlije' ? 5 : 0], ['oklopnici', p.empire === 'srbija' && foe && pts[foe.id] > pts[p.id] ? 18 : 0], ['inat', p.spite ? 10 : 0], ['ustanici', this.owned(p).length ? 0 : 12], ['saveznik', this.arrows.some(x => x.to === id && x.p !== p.id && this.allied(p, this.byId(x.p))) ? ALLY_BONUS : 0]] : []) };
      }).sort((a, b) => b.total - a.total || b.score - a.score);
      const top = attackers.find(a => a.score > 0);
      const wins = !!top && top.total > def.total;
      return { region: id, from: foe ? foe.id : null, attackers, def, winner: wins ? top.p : null, result: !wins ? 'held' : isCap && l.wall ? 'wall' : 'captured', capital: isCap };
    }).sort((a, b) => a.capital - b.capital || !!a.from - !!b.from);

    for (const p of this.players) p.spite = false;
    for (const b of this.battles) {
      const l = this.land[b.region], foe = b.from && this.byId(b.from);
      if (b.result === 'captured') {
        const w = this.byId(b.winner);
        w.stats.won++;
        if (b.capital) { b.loot = Math.min(5, foe.gold); foe.gold -= b.loot; w.gold = Math.min(12, w.gold + b.loot); }
        Object.assign(l, { owner: w.id, fort: false, wall: 0 });
      } else if (b.result === 'wall') l.wall = 0;
      else if (foe) {
        foe.stats.held++;
        if (foe.empire === 'bosna') { foe.gold = Math.min(12, foe.gold + 2); foe.spite = true; }
      }
    }
    for (const p of this.players) if (!p.capital || this.land[p.capital].owner !== p.id) {
      const best = this.owned(p).sort((a, b) => this.value(b.id) - this.value(a.id))[0];
      p.capital = best ? best.id : null;
      if (best) this.land[best.id].wall = 1;
    }
    const total = map.regions.reduce((s, r) => s + this.value(r.id), 0);
    const dominated = Math.max(...this.sides().map(s => s.members.reduce((n, p) => n + this.landValue(p), 0))) >= total * MODES[this.mode].domination;
    this.crowned = null;
    if (this.hill && this.land[this.hill].owner) { this.crowned = this.land[this.hill].owner; this.byId(this.crowned).extra += HILL_POINTS; }
    this.phaseTo('battle', this.battleSec(this.battles.length), () => (dominated || this.final ? this.finish(dominated) : this.startRound()));
    this.onChange();
  }

  finish(dominated) {
    const ranking = this.players.map(p => ({ id: p.id, points: this.points(p), regions: this.owned(p).length, ...p.stats }))
      .sort((a, b) => b.points - a.points || b.score - a.score);
    const top = (k, min) => { const s = [...ranking].sort((a, b) => b[k] - a[k])[0]; return s[k] >= min ? s.id : null; };
    const sides = this.sides().map(s => ({ team: s.team, points: s.members.reduce((n, p) => n + this.points(p), 0), land: s.members.reduce((n, p) => n + this.landValue(p), 0), score: s.members.reduce((n, p) => n + p.stats.score, 0) }))
      .sort((a, b) => (dominated ? b.land - a.land : 0) || b.points - a.points || b.score - a.score);
    // Ko uzme dovoljan dio mape pobjeđuje i kad neko drugi ima više bodova od krune.
    if (dominated && this.mode !== 'savezi') ranking.sort((a, b) => this.landValue(this.byId(b.id)) - this.landValue(this.byId(a.id)) || b.points - a.points);
    this.result = {
      ranking, teams: this.mode === 'savezi' ? sides : null, dominated, minutes: Math.max(1, Math.round((this.clock.now() - this.startedAt) / 60000)),
      titles: [['Mudrac', 'najviše bodova znanja', top('score', 1)], ['Osvajač', 'najviše osvojenih pokrajina', top('won', 1)], ['Zid', 'najviše odbijenih napada', top('held', 1)]].filter(t => t[2]),
    };
    this.phaseTo('end', 0, null);
    this.onChange();
  }

  // ---------- ulaz ----------
  action(token, m) {
    const p = this.byToken(token);
    if (m.type === 'join') { const e = this.join(token, m.name); this.onChange(); return e; }
    if (!p) return 'Prvo uđi u igru.';
    const lobby = this.phase === 'lobby', host = p === this.host();
    let err;
    switch (m.type) {
      case 'empire':
        if (!lobby) return;
        if (!EMP[m.id]) return 'Nepoznato carstvo.';
        if (this.players.some(q => q !== p && !q.bot && q.empire === m.id)) return 'To carstvo je već uzeto.';
        p.empire = m.id;
        for (const b of this.players) if (b.bot && b.empire === m.id) b.empire = null;
        for (const b of this.players) if (b.bot && !b.empire) b.empire = pick(this.freeEmpires()).id;
        break;
      case 'leave': if (lobby) this.players = this.players.filter(q => q !== p); break;
      case 'bot': if (!lobby || !host) return 'Samo domaćin dodaje botove.'; err = this.addBot(); break;
      case 'kick': if (!lobby || !host) return 'Samo domaćin može ukloniti igrača.'; this.players = this.players.filter(q => q.id !== m.id || q === p); break;
      case 'minutes': if (!lobby || !host || ![10, 15, 20].includes(m.value)) return; this.minutes = m.value; break;
      case 'mode': if (!lobby || !host || typeof m.id !== 'string' || !Object.hasOwn(MODES, m.id)) return; this.mode = m.id; break;
      case 'theme': {
        if (!lobby || !host || typeof m.id !== 'string' || !Object.hasOwn(THEMES, m.id)) return;
        const next = this.themes.includes(m.id) ? this.themes.filter(t => t !== m.id) : [...this.themes, m.id];
        if (!next.length) return 'Bar jedna tema mora ostati uključena.';
        this.themes = next; this.themeQueue = null; break;
      }
      case 'cat': {
        if (!lobby || !host || !this.themes.includes(m.theme) || typeof m.id !== 'string' || !Object.hasOwn(THEMES[m.theme].cats, m.id)) return;
        const cur = this.cats[m.theme], next = cur.includes(m.id) ? cur.filter(c => c !== m.id) : [...cur, m.id];
        if (!next.length) return 'Bar jedna kategorija mora ostati. Isključi cijelu temu ako je ne želiš.';
        this.cats[m.theme] = next; break;
      }
      case 'team': {
        const q = m.id ? this.byId(m.id) : p;
        if (!lobby || !q || (q !== p && !host)) return 'Samo domaćin prebacuje druge igrače.';
        q.team = 1 - q.team; break;
      }
      case 'start': if (!lobby) return; if (!host) return 'Samo domaćin pokreće partiju.'; err = this.start(); break;
      case 'orders': err = this.setOrders(p, m); if (!err && m.ready) this.setReady(p); break;
      case 'answer': err = this.submit(p, m.value); break;
      case 'lobby': if (!host) return 'Samo domaćin vraća igru u predvorje.'; this.toLobby(); break;
      default: return 'Nepoznata radnja.';
    }
    if (!err) this.onChange();
    return err;
  }
  setConnected(token, on) {
    const p = this.byToken(token);
    if (!p || p.connected === on) return;
    p.connected = on;
    if (!on && this.phase === 'orders' && this.players.some(q => !q.bot && q.connected) && this.players.every(q => q.ready || !q.connected)) return this.advance();
    if (!on && this.phase === 'question' && this.players.some(q => !q.bot && q.connected) && this.players.every(q => q.answer || !q.connected)) return this.advance();
    this.onChange();
  }

  // ---------- pogled za jednog igrača (bez tuđih tajni) ----------
  view(token) {
    const me = this.byToken(token), host = this.host(), ph = this.phase, live = ph !== 'lobby';
    const shown = ph === 'answer' || ph === 'battle';
    const s = {
      phase: ph, left: this.deadline ? Math.max(0, this.deadline - this.clock.now()) : null, round: this.round, final: this.final,
      gameLeft: live && this.endsAt ? Math.max(0, this.endsAt - this.clock.now()) : null,
      minutes: this.minutes, mode: this.mode, themes: this.themes, cats: this.cats, hill: this.hill, crowned: ph === 'battle' ? this.crowned : null,
      battleLen: ph === 'battle' ? this.battleSec(this.battles.length) : 0, host: host ? host.id : null, land: this.land, event: this.event, result: this.result,
      players: this.players.map(p => ({
        id: p.id, name: p.name, empire: p.empire, team: this.mode === 'savezi' ? p.team : null, bot: p.bot, connected: p.connected,
        ...(live ? { points: this.points(p), gold: p.gold, capital: p.capital, regions: this.owned(p).length, done: ph === 'orders' ? p.ready : ph === 'question' ? !!p.answer : false } : {}),
        ...(shown ? { answer: p.answer } : {}),
      })).sort((a, b) => (live ? b.points - a.points : 0)),
      arrows: ph === 'reveal' && this.hasEvent('magla') ? this.arrows.filter(a => me && a.p === me.id) : ph === 'orders' ? [] : this.arrows,
      battles: ph === 'battle' ? this.battles : [],
      values: live ? Object.fromEntries(map.regions.map(r => [r.id, this.value(r.id)])) : null,
    };
    if (this.question && (ph === 'question' || shown)) {
      const { spy, answer, tol, place, years, ...pub } = this.question;
      s.question = pub;
      if (shown) Object.assign(s.question, { answer, place, years });
      else if (me && me.orders.spy) s.question.spy = spy;
    }
    if (me) {
      s.me = { id: me.id };
      if (live) Object.assign(s.me, {
        orders: me.orders, ready: me.ready, allies: ph === 'orders' ? this.players.filter(p => p !== me && this.allied(p, me)).map(p => ({ id: p.id, targets: p.orders.targets })) : [], answered: ph === 'question' && me.answer ? me.answer.value : null,
        reachable: ph === 'orders' ? this.reachable(me) : [], cost: { second: this.freeSecond() ? 0 : COST.second, fort: COST.fort, spy: this.spyCost(me) },
      });
    }
    return s;
  }
}
const pub = o => Object.entries(o).map(([id, x]) => ({ id, name: x.name, text: x.text }));
module.exports = { Game, EMPIRES, MODES: pub(MODES), TEAMS, THEMES: Object.entries(THEMES).map(([id, t]) => ({ id, name: t.name, text: t.text, cats: pub(t.cats) })) };
