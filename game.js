'use strict';
const { map } = require('./map');
const EMPIRES = require('./empires');
const THEMES = require('./questions');
const { TYPES, shuffle, clamp } = require('./questions/tipovi');

const REG = Object.fromEntries(map.regions.map(r => [r.id, r]));
const EMP = Object.fromEntries(EMPIRES.map(e => [e.id, e]));
const CONT = Object.entries(map.continents).map(([id, c]) => ({ id, ...c, regions: map.regions.filter(r => r.continent === id).map(r => r.id) }));
const MAX_PLAYERS = 8, MAX_GOLD = 15, START_GOLD = 5;
const SECOND = 2, BUILD = 2; // doplata za drugi napad; cijena bunkera ili PZO-a
// range: koliko teritorija daleko; air: gađa je PZO, a ne bunker; sea: smije preko morskih ruta
const UNITS = {
  pjesadija: { name: 'Pješadija', cost: 0, power: 0, range: 1, sea: true, air: false, text: 'Besplatna. Napada susjede, i preko morskih ruta.' },
  tenk: { name: 'Tenkovi', cost: 2, power: 14, range: 1, sea: false, air: false, text: 'Jak udar na susjeda, ali samo kopnom.' },
  dron: { name: 'Dronovi', cost: 2, power: 4, range: 2, sea: true, air: true, text: 'Do 2 teritorije daleko. Izviđa: dobijaš pomoć na pitanju.' },
  avion: { name: 'Avioni', cost: 3, power: 9, range: 3, sea: true, air: true, text: 'Do 3 teritorije daleko, preko svega.' },
  raketa: { name: 'Raketa', cost: 5, power: 12, range: 99, sea: true, air: true, text: 'Gađa bilo koju tačku svijeta i odmah ruši zidine prijestolnice.' },
};
const BONUS = { home: 8, bunker: 16, pzo: 16, wall: 10, siege: -10, ally: 10, uprising: 12 };
const T = { firstOrders: 55, orders: 35, reveal: 5, answer: 9, finale: 12, cine: 8.5 };
// speed: množilac trajanja faza; domination: udio vrijednosti svijeta za trenutnu pobjedu
const MODES = {
  klasika: { name: 'Svjetski rat znanja', text: 'Svako za sebe. Osvoji što veći dio svijeta.', speed: 1, domination: .5 },
  blic: { name: 'Blic', text: 'Kraće vrijeme za sve, a drugi napad je uvijek bez doplate.', speed: .65, domination: .5 },
  jezgro: { name: 'Energetsko jezgro', text: 'Svake runde jezgro se pojavi na drugoj teritoriji. Svi je mogu napasti, a ko je drži na kraju runde dobija 3 boda.', speed: 1, domination: .5 },
  savezi: { name: 'Savezi', text: 'Sjever protiv Juga. Saveznici vide naredbe jedni drugih i jači su kad zajedno napadnu isto mjesto.', speed: 1, domination: .7 },
};
const TEAMS = ['Sjever', 'Jug'];
const HILL_POINTS = 3;
const EVENTS = [
  { id: 'fond', name: 'Međunarodni fond', text: 'Najbolji na pitanju dobija 4 kredita.' },
  { id: 'mobilizacija', name: 'Opća mobilizacija', text: 'Drugi napad je ove runde bez doplate.' },
  { id: 'sajber', name: 'Sajber-napad', text: 'Bunkeri, PZO i zidine ove runde ne rade.' },
  { id: 'pobuna', name: 'Pobuna', text: '' },
  { id: 'sateliti', name: 'Kvar na satelitima', text: 'Niko neće vidjeti ko koga napada do same bitke.' },
  { id: 'nalaziste', name: 'Novo nalazište', text: '' },
  { id: 'gorivo', name: 'Nestašica goriva', text: 'Tenkovi i avioni ove runde koštaju 1 kredit više.' },
  { id: 'sporazum', name: 'Sporazum o raketama', text: 'Rakete su ove runde zabranjene.' },
];
const BOT_NAMES = ['Bot Alfa', 'Bot Bravo', 'Bot Delta', 'Bot Eho', 'Bot Foks', 'Bot Golf', 'Bot Kilo', 'Bot Lima'];
const pick = a => a[Math.floor(Math.random() * a.length)];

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
    this.themes = Object.keys(THEMES);
    this.cats = Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, Object.keys(t.cats)]));
    this.timers = new Set();
    this.paused = null;
    this.kicked = new Set();
    this.toLobby();
  }

  // ---------- vrijeme ----------
  after(sec, fn) { const t = { fn, due: this.clock.now() + sec * 1000 }; this.timers.add(t); this.arm(t); }
  arm(t) { t.id = this.clock.set(() => { this.timers.delete(t); t.fn(); }, Math.max(0, t.due - this.clock.now())); }
  clearTimers() { for (const t of this.timers) this.clock.clear(t.id); this.timers.clear(); }
  /** Zamrzne partiju (npr. za vrijeme namaza). */
  pause() {
    if (this.paused) return;
    this.paused = { at: this.clock.now() };
    for (const t of this.timers) this.clock.clear(t.id);
    this.onChange();
  }
  /** Nastavi tačno gdje je stalo; prekinuto pitanje zamijeni se novim, jer su ga svi već vidjeli. */
  resume() {
    if (!this.paused) return;
    const d = this.clock.now() - this.paused.at;
    this.paused = null;
    for (const k of ['deadline', 'startedAt', 'endsAt', 'askedAt']) if (this[k]) this[k] += d;
    for (const t of this.timers) { t.due += d; this.arm(t); }
    if (this.phase === 'question') this.ask(); else this.onChange();
  }
  phaseTo(name, sec, next) {
    this.clearTimers();
    this.phase = name;
    this.deadline = sec ? this.clock.now() + sec * 1000 : null;
    this.next = next;
    if (sec) this.after(sec, () => this.advance());
  }
  advance() { const n = this.next; this.next = null; if (n) n(); }

  // ---------- pomoćno ----------
  byToken(t) { return t ? this.players.find(p => p.token === t) : undefined; }
  byId(id) { return this.players.find(p => p.id === id); }
  owned(p) { return map.regions.filter(r => this.land[r.id].owner === p.id); }
  value(id) { const l = this.land[id]; return REG[id].value + l.bonus + (l.crown ? 2 : 0); }
  landValue(p) { return this.owned(p).reduce((s, r) => s + this.value(r.id), 0); }
  continents(p) { return CONT.filter(c => c.regions.every(id => this.land[id].owner === p.id)); }
  points(p) { return this.landValue(p) + this.continents(p).reduce((s, c) => s + c.bonus, 0) + (p.extra || 0); }
  sides() { return this.mode === 'savezi' ? TEAMS.map((name, t) => ({ team: t, members: this.players.filter(p => p.team === t) })) : this.players.map(p => ({ team: null, members: [p] })); }
  allied(a, b) { return this.mode === 'savezi' && a.team === b.team; }
  speed() { return MODES[this.mode].speed; }
  sec(name) { return Math.round((T[name] || TYPES[name].sec) * this.speed()); }
  battleStep(n) { return clamp(18 / Math.max(1, n), 1.3, 2.8) * (this.mode === 'blic' ? .75 : 1); }
  worstRound() { return this.sec('orders') + this.sec('reveal') + this.sec('match') + this.sec('answer') + 25 + T.cine + 1; }
  hasEvent(id) { return !!this.event && this.event.id === id; }
  host() { return this.players.find(p => !p.bot && p.connected); }
  mod(p) { return EMP[p.empire].mod; }

  // ---------- predvorje ----------
  toLobby() {
    this.clearTimers();
    Object.assign(this, { phase: 'lobby', deadline: null, round: 0, land: {}, event: null, question: null, battles: [], arrows: [], final: false, result: null, finale: null, hill: null, endsAt: null });
    this.players = this.players.filter(p => p.bot || p.connected);
  }
  join(token, name) {
    name = String(name || '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 14);
    if (!name) return 'Upiši ime.';
    const p = this.byToken(token), taken = this.players.some(q => q !== p && q.name.toLowerCase() === name.toLowerCase());
    if (taken) return 'To ime je zauzeto u ovoj sobi.';
    if (p) { p.name = name; return; }
    if (this.kicked.has(token)) return 'Domaćin te uklonio iz ove sobe.';
    if (this.phase !== 'lobby') return 'Partija je u toku. Gledaj dok se ne završi, pa uđi u sljedeću.';
    if (this.players.length >= MAX_PLAYERS) return 'Sva mjesta su popunjena.';
    this.players.push({ id: 'p' + this.nextId++, token, name, empire: pick(this.freeEmpires()).id, team: this.smallerTeam(), bot: false, connected: true });
  }
  smallerTeam() { const n = t => this.players.filter(p => p.team === t).length; return n(0) <= n(1) ? 0 : 1; }
  freeEmpires() { return EMPIRES.filter(e => !this.players.some(p => p.empire === e.id)); }
  addBot() {
    if (this.players.length >= MAX_PLAYERS) return 'Sva mjesta su popunjena.';
    const name = BOT_NAMES.find(n => !this.players.some(p => p.name === n));
    this.players.push({ id: 'p' + this.nextId++, token: null, name, empire: pick(this.freeEmpires()).id, team: this.smallerTeam(), bot: true, connected: true, skill: .4 + Math.random() * .25 });
  }

  start() {
    if (this.players.length < 2) return 'Trebaju bar dva igrača. Dodaj bota ako si sam.';
    if (this.mode === 'savezi') {
      const [a, b] = this.sides().map(s => s.members.length);
      if (a !== b) return `Savezi moraju biti jednaki, a sada je ${a} prema ${b}. Prebaci igrača ili dodaj bota.`;
    }
    this.land = Object.fromEntries(map.regions.map(r => [r.id, { owner: null, bunker: false, pzo: false, wall: 0, crown: false, bonus: 0 }]));
    for (const p of this.players) {
      Object.assign(p, { gold: START_GOLD, extra: 0, capital: EMP[p.empire].capital, spite: false, units: {}, stats: { correct: 0, answered: 0, won: 0, held: 0, score: 0 } });
      Object.assign(this.land[p.capital], { owner: p.id, wall: 1, crown: true });
    }
    // Svako naizmjenično dobija dvije najbliže slobodne teritorije.
    const crowns = new Set(this.players.map(p => p.capital));
    for (const order of [this.players, [...this.players].reverse()]) for (const p of order) {
      const mine = this.owned(p).map(r => r.id), c = REG[p.capital];
      const free = map.regions.filter(r => !this.land[r.id].owner && !crowns.has(r.id) && r.value < 3)
        .sort((a, b) => (b.adj.some(x => mine.includes(x)) - a.adj.some(x => mine.includes(x))) || a.value - b.value || Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y));
      if (free[0]) this.land[free[0].id].owner = p.id;
    }
    this.startedAt = this.clock.now();
    this.endsAt = this.startedAt + this.minutes * 60000;
    Object.assign(this, { round: 0, lastEvents: [], lastTypes: [], lastCine: 0, result: null, finale: null });
    this.startRound();
  }

  // ---------- 1. naredbe ----------
  startRound() {
    this.round++;
    // Partija nikad ne prelazi zadano vrijeme: posljednja runda počinje dok za nju sigurno ima mjesta.
    this.final = this.endsAt - this.clock.now() < (2 * this.worstRound() + T.finale) * 1000;
    Object.assign(this, { question: null, battles: [], arrows: [], event: null });
    if (!this.final && this.round > 1 && this.round % 2 === 0) this.rollEvent();
    if (this.mode === 'jezgro') {
      const lead = [...this.players].sort((a, b) => this.points(b) - this.points(a))[0];
      const spots = map.regions.filter(r => r.id !== this.hill && !this.players.some(p => p.capital === r.id));
      const fair = spots.filter(r => this.land[r.id].owner !== lead.id);
      this.hill = pick(fair.length ? fair : spots).id;
    }
    for (const p of this.players) {
      if (this.round > 1) p.gold = Math.min(MAX_GOLD, p.gold + 1 + Math.floor(this.owned(p).length / 4) + (this.round % 4 === 0 && this.mod(p).solar || 0));
      p.orders = { targets: [], bunker: null, pzo: null };
      p.ready = false; p.answer = null;
    }
    this.phaseTo('orders', this.sec(this.round === 1 ? 'firstOrders' : 'orders'), () => this.reveal());
    for (const p of this.players) if (p.bot) this.after((3 + Math.random() * 7) * this.speed(), () => { this.botOrders(p); this.setReady(p); this.onChange(); });
    this.onChange();
  }
  rollEvent() {
    const e = { ...pick(EVENTS.filter(x => !this.lastEvents.includes(x.id))) };
    this.lastEvents = [...this.lastEvents, e.id].slice(-4);
    if (e.id === 'pobuna') {
      const leader = [...this.players].sort((a, b) => this.points(b) - this.points(a))[0];
      const target = pick(this.owned(leader).filter(r => r.id !== leader.capital));
      if (!target) return;
      Object.assign(this.land[target.id], { owner: null, bunker: false, pzo: false });
      e.region = target.id;
      e.text = `${target.name} se odmeće. ${leader.name} gubi teritoriju.`;
    }
    if (e.id === 'nalaziste') {
      const r = pick(map.regions.filter(r => this.land[r.id].bonus === 0 && !this.land[r.id].crown));
      this.land[r.id].bonus = 2;
      e.region = r.id;
      e.text = `${r.name} od sada vrijedi 2 boda više.`;
    }
    this.event = e;
  }
  /** Mete po vrsti jedinice: { pjesadija: [id...], tenk: [...] ... } */
  reach(p) {
    const mine = this.owned(p).map(r => r.id);
    const legal = id => { const o = this.land[id].owner; return !o || (o !== p.id && !this.allied(p, this.byId(o))); };
    const all = map.regions.map(r => r.id), out = {};
    const rings = [new Set(mine)]; // ring n: sve do n koraka
    for (let i = 1; i <= 3; i++) rings.push(new Set([...rings[i - 1]].flatMap(id => [id, ...REG[id].adj])));
    for (const [u, x] of Object.entries(UNITS)) {
      let ids;
      if (u === 'raketa') ids = this.hasEvent('sporazum') ? [] : all;
      else if (!mine.length) ids = u === 'pjesadija' ? all : []; // bez zemlje: ustanak bilo gdje
      else {
        ids = new Set(u === 'tenk' ? mine.flatMap(id => REG[id].land) : rings[x.range]);
        if (u === 'pjesadija' && this.mod(p).landing) map.regions.forEach(r => r.coast && ids.add(r.id));
        if (u === 'pjesadija' && this.hill) ids.add(this.hill);
      }
      out[u] = [...ids].filter(legal);
    }
    return out;
  }
  freeSecond() { return this.final || this.mode === 'blic' || this.hasEvent('mobilizacija'); }
  unitCost(p, u) { return Math.max(0, UNITS[u].cost - ((this.mod(p).cheap || {})[u] || 0)) + (this.hasEvent('gorivo') && (u === 'tenk' || u === 'avion') ? 1 : 0); }
  buildCost(p) { return this.mod(p).build || BUILD; }
  cost(p, o) { return o.targets.reduce((s, t) => s + this.unitCost(p, t.unit), 0) + (o.targets.length > 1 && !this.freeSecond() ? SECOND : 0) + ((o.bunker ? 1 : 0) + (o.pzo ? 1 : 0)) * this.buildCost(p); }
  setOrders(p, raw) {
    if (this.phase !== 'orders' || p.ready) return 'Naredbe su već zaključane.';
    const reach = this.reach(p), o = { targets: [], bunker: null, pzo: null };
    for (const t of Array.isArray(raw.targets) ? raw.targets.slice(0, 2) : []) {
      if (!t || typeof t.unit !== 'string' || !Object.hasOwn(UNITS, t.unit) || !reach[t.unit].includes(t.to)) return 'Ta jedinica ne može dobaciti do te mete.';
      if (o.targets.some(x => x.to === t.to)) return 'Istu metu možeš napasti samo jednom u rundi.';
      o.targets.push({ to: t.to, unit: t.unit });
    }
    for (const k of ['bunker', 'pzo']) if (typeof raw[k] === 'string' && Object.hasOwn(this.land, raw[k]) && this.land[raw[k]].owner === p.id && !this.land[raw[k]][k]) o[k] = raw[k];
    if (this.cost(p, o) > p.gold) return 'Nemaš dovoljno kredita.';
    p.orders = o;
  }
  setReady(p) {
    if (this.phase !== 'orders') return;
    p.ready = true;
    if (this.players.every(q => q.ready || !q.connected)) this.advance();
  }
  botOrders(p) {
    if (this.phase !== 'orders') return;
    const pts = new Map(this.players.map(q => [q.id, this.points(q)])), mine = pts.get(p.id), reach = this.reach(p), o = { targets: [], bunker: null, pzo: null }, save = Math.random() < .3 ? 2 : 0;
    const strong = new Set(CONT.filter(c => c.regions.filter(r => this.land[r].owner === p.id).length > 2).flatMap(c => c.regions)); // kontinent na kojem već ima uporište
    const options = Object.entries(reach).flatMap(([unit, ids]) => ids.map(id => {
      const l = this.land[id], foe = l.owner && this.byId(l.owner), x = UNITS[unit];
      let s = this.value(id) + Math.random() * 3 + (x.power + ((this.mod(p).unit || {})[unit] || 0)) / 8 - this.unitCost(p, unit) * .55 + (unit === 'dron' ? .8 : 0);
      if (!foe) s += 1.5; else if (pts.get(foe.id) > mine) s += 1.5;
      if (id === this.hill) s += 2.5;
      if (strong.has(id)) s += 1;
      if (this.players.some(a => a !== p && this.allied(a, p) && a.orders.targets.some(t => t.to === id))) s += 1;
      if (x.air ? l.pzo : l.bunker) s -= 2.5;
      if (foe && foe.capital === id) s -= unit === 'raketa' ? 0 : 1;
      return { s, unit, to: id };
    })).sort((a, b) => b.s - a.s);
    for (const x of options) {
      if (o.targets.length === 2) break;
      if (o.targets.some(t => t.to === x.to)) continue;
      const next = { ...o, targets: [...o.targets, { to: x.to, unit: x.unit }] };
      if (this.cost(p, next) <= p.gold - save) o.targets = next.targets;
    }
    for (const k of ['bunker', 'pzo']) if (p.gold - this.cost(p, o) >= this.buildCost(p) && Math.random() < .35) {
      const spot = this.owned(p).filter(r => !this.land[r.id][k]).sort((a, b) => this.value(b.id) - this.value(a.id))[0];
      if (spot) o[k] = spot.id;
    }
    p.orders = o;
  }

  // ---------- 2. pokret ----------
  reveal() {
    for (const p of this.players) {
      p.gold -= this.cost(p, p.orders);
      for (const k of ['bunker', 'pzo']) if (p.orders[k]) this.land[p.orders[k]][k] = true;
      p.intel = p.orders.targets.some(t => t.unit === 'dron');
    }
    this.arrows = this.players.flatMap(p => p.orders.targets.map(({ to, unit }) => {
      const t = REG[to], own = this.owned(p), near = a => a.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0];
      const from = near(own.filter(r => r.adj.includes(to))) || near(own);
      p.units[unit] = (p.units[unit] || 0) + 1;
      return { p: p.id, from: from ? from.id : null, to, unit };
    }));
    this.phaseTo('reveal', this.sec('reveal'), () => this.ask());
    this.onChange();
  }

  // ---------- 3. pitanje ----------
  // Teme se smjenjuju ravnomjerno; pitanje se ne ponavlja dok se sva te vrste ne potroše.
  draw() {
    if (!this.themeQueue || !this.themeQueue.length) this.themeQueue = shuffle(this.themes);
    const theme = this.themeQueue.pop(), pools = {};
    for (const k of this.cats[theme]) for (const type of Object.keys(TYPES)) for (const raw of THEMES[theme].cats[k][type] || []) (pools[type] = pools[type] || []).push({ raw, cat: THEMES[theme].cats[k].name });
    let types = Object.keys(pools).filter(t => pools[t].length >= (TYPES[t].needs || 1));
    const fresh = types.filter(t => !this.lastTypes.includes(t)); if (fresh.length) types = fresh;
    const type = pick(types.flatMap(t => Array(TYPES[t].weight).fill(t))), pool = pools[type];
    let left = pool.filter(x => !this.used.has(x.raw));
    if (!left.length) { left = pool; pool.forEach(x => this.used.delete(x.raw)); }
    const x = pick(left);
    if (typeof x.raw !== 'function') this.used.add(x.raw);
    this.lastTypes = [...this.lastTypes, type].slice(-2);
    return { raw: typeof x.raw === 'function' ? x.raw() : x.raw, type, cat: x.cat, theme: THEMES[theme].name, pool: pool.map(y => y.raw) };
  }
  ask() {
    const { raw, type, cat, theme, pool } = this.draw(), { pub, text, ...secret } = TYPES[type].build(raw, pool);
    this.question = { type, kind: TYPES[type].name, text: text || raw.q, cat, theme, fact: raw.f || '', ...pub, ...secret, open: Object.keys(pub) };
    this.askedAt = this.clock.now();
    for (const p of this.players) p.answer = null;
    this.phaseTo('question', this.sec(type), () => this.showAnswer());
    if (secret.clues) secret.clues.forEach((_, i) => i && this.after(i * TYPES[type].step * this.speed() + .05, () => this.onChange()));
    for (const p of this.players) if (p.bot) this.after(3 + Math.random() * (this.sec(type) - 7), () => { this.submit(p, TYPES[type].bot(this.question, Math.random() < p.skill + (p.intel ? .2 : 0))); this.onChange(); });
    this.onChange();
  }
  cluesShown() { return Math.min(this.question.clues.length, 1 + Math.floor((this.clock.now() - this.askedAt) / (TYPES.clues.step * this.speed() * 1000))); }
  submit(p, a) {
    const q = this.question;
    if (this.phase !== 'question' || p.answer) return 'Odgovor je već zaključan.';
    const t = TYPES[q.type];
    if (!t.valid(a, q)) return 'Neispravan odgovor.';
    if (t.clean) a = t.clean(a);
    const speed = clamp(1 - (this.clock.now() - this.askedAt) / (this.sec(q.type) * 1000), 0, 1), g = t.grade(q, a, speed);
    p.answer = { value: a, score: g.score < 12 ? 0 : Math.round(g.score), right: g.right, info: g.info };
    if (this.players.every(x => x.answer || !x.connected)) this.after(.6, () => this.phase === 'question' && this.advance());
  }
  showAnswer() {
    for (const p of this.players) {
      if (!p.answer) p.answer = { value: null, score: 0, right: false, info: 'bez odgovora' };
      p.stats.answered++; p.stats.score += p.answer.score;
      if (p.answer.right) { p.stats.correct++; p.gold = Math.min(MAX_GOLD, p.gold + 1); } // znanje donosi kredit
    }
    const best = Math.max(...this.players.map(p => p.answer.score));
    if (this.hasEvent('fond') && best > 0) this.players.filter(p => p.answer.score === best).forEach(p => { p.gold = Math.min(MAX_GOLD, p.gold + 4); });
    this.phaseTo('answer', this.sec('answer'), () => this.fight());
    this.onChange();
  }

  // ---------- 4. bitke ----------
  fight() {
    const sieges = {}, off = this.hasEvent('sajber');
    this.arrows.forEach(a => { const o = this.land[a.to].owner; if (o) sieges[o] = (sieges[o] || 0) + 1; });
    const side = (score, bonus) => { const b = bonus.filter(x => x[1]); return { score, bonus: b, total: score + b.reduce((s, x) => s + x[1], 0) }; };
    this.battles = [...new Set(this.arrows.map(a => a.to))].map(id => {
      const l = this.land[id], foe = l.owner && this.byId(l.owner), isCap = !!foe && foe.capital === id;
      const def = foe
        ? side(foe.answer.score, [['domaći teren', BONUS.home], ['zidine', isCap && l.wall && !off ? BONUS.wall : 0], ['ledeni štit', this.mod(foe).defend || 0], ['opkoljen', this.mod(foe).nosiege ? 0 : BONUS.siege * (sieges[foe.id] - 1)]])
        : side(0, [['posada', 22 + 8 * (this.value(id) - 1)]]);
      const attackers = this.arrows.filter(a => a.to === id).map(a => {
        const p = this.byId(a.p), u = UNITS[a.unit], guard = u.air ? 'pzo' : 'bunker';
        return { p: p.id, unit: a.unit, from: a.from, ...side(p.answer.score, p.answer.score ? [
          [u.name.toLowerCase(), u.power + ((this.mod(p).unit || {})[a.unit] || 0)], [u.air ? 'PZO' : 'bunker', l[guard] && !off ? -BONUS[guard] : 0], ['kontranapad', p.spite ? this.mod(p).spite : 0],
          ['ustanak', this.owned(p).length ? 0 : BONUS.uprising], ['saveznik', this.arrows.some(x => x.to === id && x.p !== p.id && this.allied(p, this.byId(x.p))) ? BONUS.ally : 0]] : []) };
      }).sort((a, b) => b.total - a.total || b.score - a.score);
      const top = attackers.find(a => a.score > 0), wins = !!top && top.total > def.total;
      return { region: id, from: foe ? foe.id : null, attackers, def, winner: wins ? top.p : null, unit: (wins ? top : attackers[0]).unit, result: !wins ? 'held' : isCap && l.wall && top.unit !== 'raketa' ? 'wall' : 'captured', capital: isCap };
    }).sort((a, b) => a.capital - b.capital || !!a.from - !!b.from);

    for (const p of this.players) p.spite = false;
    for (const b of this.battles) {
      const l = this.land[b.region], foe = b.from && this.byId(b.from);
      if (b.result === 'captured') {
        const w = this.byId(b.winner);
        w.stats.won++; w.lastWin = { region: b.region, unit: b.unit, victim: b.from, round: this.round };
        if (b.capital) { b.loot = Math.min(5, foe.gold); foe.gold -= b.loot; w.gold = Math.min(MAX_GOLD, w.gold + b.loot); }
        Object.assign(l, { owner: w.id, bunker: false, pzo: false, wall: 0 });
      } else if (b.result === 'wall') l.wall = 0;
      else if (foe) {
        foe.stats.held++;
        if (this.mod(foe).spite) { foe.gold = Math.min(MAX_GOLD, foe.gold + 2); foe.spite = true; }
      }
    }
    for (const p of this.players) if (!p.capital || this.land[p.capital].owner !== p.id) {
      const best = this.owned(p).sort((a, b) => this.value(b.id) - this.value(a.id))[0];
      p.capital = best ? best.id : null;
      if (best) this.land[best.id].wall = 1;
    }
    const total = map.regions.reduce((s, r) => s + this.value(r.id), 0);
    const dominated = Math.max(...this.sides().map(s => s.members.reduce((n, p) => n + this.landValue(p), 0))) >= total * MODES[this.mode].domination;
    const ending = dominated || this.final;
    this.crowned = null;
    if (this.hill && this.land[this.hill].owner) { this.crowned = this.land[this.hill].owner; this.byId(this.crowned).extra += HILL_POINTS; }
    // Filmska scena: uvijek kad padne prijestolnica, a inače povremeno. Prije finala je nema, jer slijedi veća.
    const falls = this.battles.filter(b => b.result === 'captured'), cap = falls.find(b => b.capital);
    const star = ending ? null : cap || (this.mode !== 'blic' && this.round - this.lastCine >= 2 && pick(falls.filter(b => b.from)));
    if (star) { star.cine = true; this.lastCine = this.round; }
    const step = this.battleStep(this.battles.length); let at = .6;
    for (const b of this.battles) { b.at = at; b.dur = b.cine ? T.cine : step; at += b.dur; }
    this.battleLen = at + 3;
    this.phaseTo('battle', this.battleLen, () => (ending ? this.finish(dominated) : this.startRound()));
    this.onChange();
  }

  finish(dominated) {
    const ranking = this.players.map(p => ({ id: p.id, points: this.points(p), regions: this.owned(p).length, ...p.stats }))
      .sort((a, b) => b.points - a.points || b.score - a.score);
    const top = (k, min) => { const s = [...ranking].sort((a, b) => b[k] - a[k])[0]; return s[k] >= min ? s.id : null; };
    const sides = this.sides().map(s => ({ team: s.team, points: s.members.reduce((n, p) => n + this.points(p), 0), land: s.members.reduce((n, p) => n + this.landValue(p), 0), score: s.members.reduce((n, p) => n + p.stats.score, 0) }))
      .sort((a, b) => (dominated ? b.land - a.land : 0) || b.points - a.points || b.score - a.score);
    // Ko uzme dovoljan dio svijeta pobjeđuje i kad neko drugi ima više bodova od jezgra ili kontinenata.
    if (dominated && this.mode !== 'savezi') ranking.sort((a, b) => this.landValue(this.byId(b.id)) - this.landValue(this.byId(a.id)) || b.points - a.points);
    const teams = this.mode === 'savezi' ? sides : null, minutes = Math.max(1, Math.round((this.clock.now() - this.startedAt) / 60000));
    this.result = {
      ranking, teams, dominated, minutes,
      titles: [['Mudrac', 'najviše bodova znanja', top('score', 1)], ['Osvajač', 'najviše osvojenih teritorija', top('won', 1)], ['Štit', 'najviše odbijenih napada', top('held', 1)]].filter(t => t[2]),
    };
    // Završni udarac: posljednje osvajanje pobjednika.
    const w = this.byId(teams ? ranking.find(r => this.byId(r.id).team === teams[0].team).id : ranking[0].id), last = w.lastWin;
    const fav = Object.entries(w.units).sort((a, b) => b[1] - a[1])[0];
    this.finale = { p: w.id, team: teams ? teams[0].team : null, unit: last ? last.unit : fav ? fav[0] : 'pjesadija', region: last ? last.region : w.capital, victim: last ? last.victim : null, dominated: !!dominated };
    this.phaseTo('finale', T.finale, () => { this.phaseTo('end', 0, null); this.onChange(); });
    this.onChange();
  }

  // ---------- ulaz ----------
  action(token, m) {
    const p = this.byToken(token);
    if (m.type === 'join') { const e = this.join(token, m.name); if (!e) this.onChange(); return e; }
    if (!p) return 'Prvo uđi u igru.';
    const lobby = this.phase === 'lobby', host = p === this.host(), hostOnly = lobby && host;
    let err;
    switch (m.type) {
      case 'empire':
        if (!lobby) return;
        if (typeof m.id !== 'string' || !Object.hasOwn(EMP, m.id)) return 'Nepoznata imperija.';
        if (this.players.some(q => q !== p && !q.bot && q.empire === m.id)) return 'Ta imperija je već uzeta.';
        { const b = this.players.find(q => q.bot && q.empire === m.id); if (b) b.empire = p.empire; }
        p.empire = m.id;
        break;
      case 'leave': if (lobby) this.players = this.players.filter(q => q !== p); break;
      case 'bot': if (!hostOnly) return 'Samo domaćin dodaje botove.'; err = this.addBot(); break;
      case 'kick': {
        if (!hostOnly) return 'Samo domaćin može ukloniti igrača.';
        const q = this.byId(m.id); if (!q || q === p) return;
        if (q.token) this.kicked.add(q.token);
        this.players = this.players.filter(x => x !== q); break;
      }
      case 'minutes': if (!hostOnly || ![10, 15, 20, 30].includes(m.value)) return; this.minutes = m.value; break;
      case 'mode': if (!hostOnly || typeof m.id !== 'string' || !Object.hasOwn(MODES, m.id)) return; this.mode = m.id; break;
      case 'theme': {
        if (!hostOnly || typeof m.id !== 'string' || !Object.hasOwn(THEMES, m.id)) return;
        const next = this.themes.includes(m.id) ? this.themes.filter(t => t !== m.id) : [...this.themes, m.id];
        if (!next.length) return 'Bar jedna tema mora ostati uključena.';
        this.themes = next; this.themeQueue = null; break;
      }
      case 'themes': if (!hostOnly) return; this.themes = m.all ? Object.keys(THEMES) : [this.themes[0]]; this.themeQueue = null; break;
      case 'cat': {
        if (!hostOnly || typeof m.theme !== 'string' || !this.themes.includes(m.theme) || typeof m.id !== 'string' || !Object.hasOwn(THEMES[m.theme].cats, m.id)) return;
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
      case 'lobby': if (!host) return 'Samo domaćin vraća igru u predvorje.'; if (this.phase !== 'end') return; this.toLobby(); break;
      default: return 'Nepoznata radnja.';
    }
    if (!err) this.onChange();
    return err;
  }
  setConnected(token, on) {
    const p = this.byToken(token);
    if (!p || p.connected === on) return;
    p.connected = on;
    if (!on && !this.paused && this.players.some(q => !q.bot && q.connected)) {
      if (this.phase === 'orders' && this.players.every(q => q.ready || !q.connected)) return this.advance();
      if (this.phase === 'question' && this.players.every(q => q.answer || !q.connected)) return this.advance();
    }
    this.onChange();
  }

  // ---------- pogled za jednog igrača (bez tuđih tajni) ----------
  view(token) {
    const me = this.byToken(token), host = this.host(), ph = this.phase, live = ph !== 'lobby', now = this.paused ? this.paused.at : this.clock.now();
    const shown = ph === 'answer' || ph === 'battle';
    const s = {
      phase: ph, left: this.deadline ? Math.max(0, this.deadline - now) : null, round: this.round, final: this.final,
      gameLeft: live && this.endsAt ? Math.max(0, this.endsAt - now) : null,
      minutes: this.minutes, mode: this.mode, themes: this.themes, cats: this.cats, hill: this.hill, crowned: ph === 'battle' ? this.crowned : null,
      battleLen: ph === 'battle' ? this.battleLen : 0, host: host ? host.id : null, land: this.land, event: this.event,
      result: ph === 'end' || ph === 'finale' ? this.result : null, finale: ph === 'finale' ? this.finale : null,
      players: this.players.map(p => ({
        id: p.id, name: p.name, empire: p.empire, team: this.mode === 'savezi' ? p.team : null, bot: p.bot, connected: p.connected,
        ...(live ? { points: this.points(p), gold: p.gold, capital: p.capital, regions: this.owned(p).length, conts: this.continents(p).map(c => c.id), done: ph === 'orders' ? p.ready : ph === 'question' ? !!p.answer : false } : {}),
        ...(shown ? { answer: p.answer } : {}),
      })).sort((a, b) => (live ? b.points - a.points : 0)),
      arrows: ph === 'reveal' && this.hasEvent('sateliti') ? this.arrows.filter(a => me && a.p === me.id) : ph === 'orders' ? [] : this.arrows,
      battles: ph === 'battle' ? this.battles : [],
      values: live ? Object.fromEntries(map.regions.map(r => [r.id, this.value(r.id)])) : null,
    };
    if (this.question && (ph === 'question' || shown)) {
      const q = this.question;
      s.question = { type: q.type, kind: q.kind, text: q.text, cat: q.cat, theme: q.theme };
      for (const k of q.open) s.question[k] = q[k];
      if (q.clues) s.question.clues = shown ? q.clues : q.clues.slice(0, this.paused ? 1 : this.cluesShown());
      if (shown) for (const k of ['answer', 'place', 'notes', 'why', 'fact']) s.question[k] = q[k];
      else if (me && me.intel) s.question.spy = q.spy;
    }
    if (me) {
      s.me = { id: me.id };
      if (live) Object.assign(s.me, {
        orders: me.orders, ready: me.ready, intel: me.intel && ph !== 'orders', allies: ph === 'orders' ? this.players.filter(p => p !== me && this.allied(p, me)).map(p => ({ id: p.id, targets: p.orders.targets })) : [],
        answered: ph === 'question' && me.answer ? me.answer.value : null, reach: ph === 'orders' ? this.reach(me) : {},
        cost: { second: this.freeSecond() ? 0 : SECOND, build: this.buildCost(me), units: Object.fromEntries(Object.keys(UNITS).map(u => [u, this.unitCost(me, u)])) },
      });
    }
    return s;
  }
}
const pub = o => Object.entries(o).map(([id, x]) => ({ id, name: x.name, text: x.text }));
module.exports = {
  Game, EMPIRES: EMPIRES.map(({ mod, ...e }) => e), MODES: pub(MODES), TEAMS, MAX_PLAYERS, BONUS,
  UNITS: Object.entries(UNITS).map(([id, u]) => ({ id, ...u })), RULES: { second: SECOND, build: BUILD, startGold: START_GOLD, maxGold: MAX_GOLD, hill: HILL_POINTS },
  TYPES: Object.entries(TYPES).map(([id, t]) => ({ id, name: t.name })),
  THEMES: Object.entries(THEMES).map(([id, t]) => ({ id, name: t.name, text: t.text, cats: pub(t.cats) })),
};
