'use strict';
// Teme i njihove kategorije. Nova tema = novi fajl u ovom folderu i jedan red ovdje.
// U svakoj kategoriji mogu biti: choice, number, map, order (nijedna vrsta nije obavezna).
//  c(pitanje, tačan, netačan, netačan, netačan)      igra sama miješa odgovore
//  n(pitanje, tačno, min, max, tolerancija, jedinica) manja tolerancija = strože
//  m(pitanje, mjesto, geo. dužina, geo. širina)       mora biti na mapi Balkana
//  o(uputa, [stavka, podatak] x4)                     tačnim redoslijedom
module.exports = {
  historija: { name: 'Historija', text: 'Carstva, bitke i kultura Balkana.', cats: { balkan: { name: 'Historija Balkana', ...require('./historija') } } },
  it: { name: 'IT', text: 'Kod, hardver, mreže i ljudi iza njih.', cats: require('./it') },
  islam: { name: 'Islam', text: 'Kur’an, siret, ibadet i civilizacija. Bitke su bez kockice.', cats: require('./islam') },
};
