'use strict';
// Kratki zapisi za pitanja. Zadnji parametar f je zanimljivost koja se pokaže uz odgovor (nije obavezna).
exports.c = (q, a, b, c, d, f) => ({ q, a: [a, b, c, d], f });                          // choice: prvi odgovor je tačan
exports.slika = (img, x) => ({ ...x, img });                                            // uz pitanje ide crtež (SVG)
exports.n = (q, a, min, max, tol, unit, f) => ({ q, a, min, max, tol, unit, f });       // number: manja tolerancija = strože
exports.m = (q, place, lon, lat, f) => ({ q, place, lon, lat, f });                     // map: geografska dužina i širina
exports.o = (q, ...a) => ({ q, a });                                                    // order: [stavka, podatak] x4, tačnim redom
exports.t = (q, a, f) => ({ q, a, f });                                                 // tf: tvrdnja, true/false, objašnjenje
exports.p = (q, ...a) => ({ q, a });                                                    // match: [lijevo, desno] x4
exports.g = (q, yes, no, f) => ({ q, yes, no, f });                                     // multi: tačni i netačni, ukupno 6
exports.s = (q, bins, a, b, f) => ({ q, bins, a, b, f });                               // sort: dvije grupe po 3 stavke
exports.w = (q, a, f) => ({ q, a: [].concat(a), f });                                   // type: priznati odgovori, prvi je glavni
exports.r = (q, a, f) => ({ q, a, f });                                                 // anagram: opis i riječ
exports.u = (clues, a, b, c, d, f) => ({ q: 'Ko ili šta sam ja?', clues, a: [a, b, c, d], f }); // clues: tragovi od težeg ka lakšem
