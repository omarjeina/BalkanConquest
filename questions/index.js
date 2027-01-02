'use strict';
// Teme i njihove kategorije. Nova tema = novi fajl u ovom folderu i jedan red ovdje.
// Zapisi pitanja su opisani u pomoc.js, a načini odgovaranja u tipovi.js. Umjesto zapisa može stajati
// i funkcija koja svaki put vrati nov zapis (vidi matematika.js).
const dopuna = require('./dopuna');
const plus = (cats, extra) => Object.fromEntries(Object.entries(cats).map(([k, v]) => [k, { ...v, ...Object.fromEntries(Object.entries(extra[k] || {}).map(([type, list]) => [type, [...(v[type] || []), ...list]])) }]));
module.exports = {
  historija: { name: 'Historija', text: 'Od piramida do Berlinskog zida, i Balkan između.', cats: plus({ svijet: require('./svijet'), balkan: { name: 'Historija Balkana', ...require('./historija') } }, dopuna.historija) },
  islam: { name: 'Islam', text: 'Kur’an, siret, ibadet i civilizacija.', cats: plus(require('./islam'), dopuna.islam) },
  sport: { name: 'Sport', text: 'Fudbal, olimpijske igre, šah i rekordi.', cats: require('./sport') },
  it: { name: 'IT', text: 'Kod, hardver, mreže i ljudi iza njih.', cats: plus(require('./it'), dopuna.it) },
  politika: { name: 'Politika i društvo', text: 'Kako radi država, BiH i međunarodne organizacije.', cats: require('./politika') },
  matematika: { name: 'Matematika', text: 'Zadaci s novim brojevima svaki put, i malo logike.', cats: require('./matematika') },
  geografija: { name: 'Geografija', text: 'Zastave, gradovi, rijeke i karta svijeta.', cats: require('./geografija') },
  nauka: { name: 'Nauka', text: 'Tijelo, priroda, hemija i svemir.', cats: require('./nauka') },
  jezik: { name: 'Jezik i književnost', text: 'Pravopis, stare riječi i velike knjige.', cats: require('./jezik') },
  zivot: { name: 'Korisno znanje', text: 'Prva pomoć, novac i sigurnost na internetu.', cats: require('./zivot') },
};
