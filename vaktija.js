'use strict';
// Vakti iz zvaničnih podataka vaktija.ba (data/vaktija.json): vrijede za svaku godinu i rade bez interneta.
// Isti račun kao u API-ju: vrijeme za Sarajevo + mjesečna razlika grada + ljetno računanje vremena.
const DATA = require('./data/vaktija.json');
const REMIND = 10 * 60000, LOCK = 20 * 60000, SUNRISE = 45 * 60000; // obavijest prije vakta, zatvoreno poslije, podsjetnik za sabah prije izlaska sunca
const NAMES = ['Zora', 'Izlazak sunca', 'Podne', 'Ikindija', 'Akšam', 'Jacija']; // zora se nigdje ne koristi, a izlazak sunca služi samo za podsjetnik
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sarajevo', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
const local = t => Object.fromEntries(fmt.formatToParts(t).map(p => [p.type, Number(p.value)]));
const offset = t => { const l = local(t); return Date.UTC(l.year, l.month - 1, l.day, l.hour, l.minute, l.second) - Math.floor(t / 1000) * 1000; };
const DEFAULT_CITY = DATA.gradovi.indexOf('Sarajevo');
const validCity = c => Number.isInteger(c) && c >= 0 && c < DATA.gradovi.length;
const hhmm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

// Svih šest vremena za dan (datum kao { year, month, day } u Sarajevu).
function day(city, d) {
  const utcNoon = Date.UTC(d.year, d.month - 1, d.day, 12), off = offset(utcNoon), dst = off > 3600000 ? 60 : 0;
  return DATA.dani[d.month - 1][d.day - 1].map((v, i) => {
    const min = v + DATA.razlike[city][d.month - 1][i] + dst;
    const friday = new Date(utcNoon).getUTCDay() === 5;
    return { name: i === 2 && friday ? 'Podne (džuma)' : NAMES[i], sunrise: i === 1, time: hhmm(min), at: Date.UTC(d.year, d.month - 1, d.day) + min * 60000 - off };
  });
}
function status(city, now = Date.now()) {
  const today = local(now), t = new Date(Date.UTC(today.year, today.month - 1, today.day + 1));
  const list = day(city, today).slice(1), all = [...list, ...day(city, { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() }).slice(1)], prayers = all.filter(p => !p.sunrise), sun = all.find(p => p.sunrise && p.at > now);
  const active = prayers.find(p => now >= p.at && now < p.at + LOCK) || null, next = prayers.find(p => p.at > now);
  return {
    city, cityName: DATA.gradovi[city], today: list.map(p => ({ name: p.name, time: p.time })),
    sunrise: { time: sun.time, left: sun.at - now, soon: sun.at - now <= SUNRISE },
    locked: active ? { name: active.name, time: active.time, left: active.at + LOCK - now } : null,
    next: { name: next.name, time: next.time, left: next.at - now, soon: next.at - now <= REMIND },
  };
}
module.exports = { status, day, validCity, DEFAULT_CITY, CITIES: DATA.gradovi, LOCK, REMIND, SUNRISE };
