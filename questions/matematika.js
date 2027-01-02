'use strict';
const { c, n, o, t, p, g, s, w, r, slika } = require('./pomoc');
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[R(0, a.length - 1)];
// Četiri različita ponuđena odgovora oko tačnog broja.
const blizu = (q, x, off, f) => { const set = new Set([x]); while (set.size < 4) { const y = x + pick(off) * pick([1, -1]); if (y >= 0) set.add(y); } return c(q, ...[...set].map(String), f); };
const svg = b => `<svg viewBox="0 0 220 130" role="img" aria-label="Skica uz zadatak" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round">${b}</svg>`;
const txt = (x, y, v) => `<text x="${x}" y="${y}" fill="currentColor" stroke="none" font-size="20" font-weight="700" text-anchor="middle">${v}</text>`;
const TRI = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20]];

module.exports = {
  racun: { // zadaci s novim brojevima svaki put
    name: 'Brzo računanje',
    type: [
      () => { const a = R(12, 49), b = R(3, 9); return w(`Koliko je ${a} · ${b}?`, String(a * b), `${Math.floor(a / 10) * 10} · ${b} + ${a % 10} · ${b} = ${Math.floor(a / 10) * 10 * b} + ${a % 10 * b}`); },
      () => { const a = R(120, 880), b = R(35, 390); return w(`Koliko je ${a} + ${b}?`, String(a + b)); },
      () => { const a = R(300, 900), b = R(45, 280); return w(`Koliko je ${a} − ${b}?`, String(a - b)); },
      () => { const b = R(3, 12), x = R(6, 25); return w(`Koliko je ${b * x} : ${b}?`, String(x)); },
      () => { const a = R(2, 9), x = R(2, 15), b = R(1, 30); return w(`Riješi: ${a}x + ${b} = ${a * x + b}. Koliko je x?`, String(x), `Oduzmi ${b}, pa podijeli sa ${a}.`); },
      () => { const s0 = R(2, 12), d = R(3, 9), k = [0, 1, 2, 3].map(i => s0 + i * d); return w(`Koji broj slijedi? ${k.join(', ')}, …`, String(s0 + 4 * d), `Svaki put se dodaje ${d}.`); },
      () => { const a = R(2, 5), k = [1, 2, 3, 4].map(i => a * 2 ** (i - 1)); return w(`Koji broj slijedi? ${k.join(', ')}, …`, String(a * 16), 'Svaki broj je dvostruko veći od prethodnog.'); },
      () => { const a = R(3, 12), b = R(3, 12), d = R(2, 9); return w(`Koliko je ${a} + ${b} · ${d}?`, String(a + b * d), 'Množenje ide prije sabiranja.'); },
    ],
    choice: [
      () => { const pr = pick([10, 15, 20, 25, 30, 40]), x = R(2, 20) * 20; return blizu(`Koliko je ${pr} % od ${x}?`, x * pr / 100, [5, 8, 10, 12, 20]); },
      () => { const c0 = R(4, 18) * 10, pr = pick([10, 20, 25, 30, 50]); return blizu(`Jakna košta ${c0 * 2} KM, a popust je ${pr} %. Kolika je nova cijena u KM?`, c0 * 2 * (100 - pr) / 100, [5, 6, 10, 14, 20], 'Popust od cijene izračunaj pa oduzmi.'); },
      () => { const v = pick([60, 80, 90, 100, 120]), h = pick([2, 3, 4]); return blizu(`Auto vozi ${v} km/h. Koliko kilometara pređe za ${h} sata?`, v * h, [20, 30, 40, 60]); },
      () => { const [a, b, x] = pick(TRI); return slika(svg(`<path d="M40 110V20L180 110Z"/><path d="M40 96h14v14" stroke-width="2"/>${txt(24, 70, a)}${txt(108, 129, b)}${txt(122, 58, '?')}`), blizu('Kolika je hipotenuza ovog pravouglog trougla?', x, [1, 2, 3, 4], `Pitagora: ${a}² + ${b}² = ${x}²`)); },
      () => { const a = R(4, 15), b = R(3, 9); return slika(svg(`<path d="M35 22h150v80H35Z"/>${txt(110, 125, a + ' m')}${txt(208, 68, b + ' m')}`), blizu('Kolika je površina ovog pravougaonika u m²?', a * b, [2, 4, 6, 8, 10], 'Površina = dužina · širina.')); },
      () => { const a = R(30, 80), b = R(30, 80); return slika(svg(`<path d="M20 110L90 18L200 110Z"/>${txt(50, 104, a + '°')}${txt(160, 104, b + '°')}${txt(92, 50, '?')}`), blizu('Koliko stepeni ima treći ugao trougla?', 180 - a - b, [5, 10, 15, 20], 'Uglovi trougla zajedno imaju 180°.')); },
    ],
    number: [
      () => { const a = R(21, 79), b = R(21, 79); return n(`Procijeni bez računanja: koliko je ${a} · ${b}?`, a * b, 200, 6500, 350); },
      () => { const a = R(5, 30) * 10 + R(1, 9); return n(`Procijeni: koliko je korijen iz ${a}, na cijeli broj?`, Math.round(Math.sqrt(a)), 1, 30, 2); },
    ],
    order: [() => { const k = [[1, 2], [1, 3], [1, 4], [2, 3], [3, 4], [1, 5], [2, 5], [5, 6]].sort(() => Math.random() - .5).slice(0, 4).sort((a, b) => a[0] / a[1] - b[0] / b[1]); return o('Poredaj razlomke od najmanjeg.', ...k.map(([a, b]) => [`${a}/${b}`, (a / b).toFixed(2).replace('.', ',')])); }],
    multi: [
      () => { const d = pick([3, 4, 6, 7]), y = new Set(), x = new Set(); while (y.size < 3) y.add(d * R(4, 15)); while (x.size < 3) { const v = R(20, 99); if (v % d) x.add(v); } return g(`Koji su brojevi djeljivi sa ${d}?`, [...y].map(String), [...x].map(String)); },
      () => g('Koji su brojevi prosti?', pick([['13', '29', '41'], ['17', '23', '53'], ['11', '37', '59']]), pick([['21', '39', '51'], ['27', '33', '57'], ['49', '15', '63']]), 'Prost broj je djeljiv samo s 1 i sam sa sobom.'),
    ],
  },
  pojmovi: {
    name: 'Pojmovi i logika',
    choice: [
      c('Koliki je zbir uglova u trouglu?', '180°', '90°', '270°', '360°'),
      c('Koji je jedini paran prost broj?', '2', '0', '4', '1'),
      c('Ko je u 9. stoljeću napisao knjigu po kojoj je algebra dobila ime?', 'El-Harezmi', 'Euklid', 'Arhimed', 'Fibonacci', 'Riječ „el-džebr“ iz naslova znači otprilike „ponovno sastavljanje“.'),
      c('Šta opisuje broj π?', 'Odnos obima i prečnika kruga', 'Površinu kvadrata', 'Brzinu svjetlosti', 'Zbir uglova'),
      c('Reket i loptica koštaju 1,10 KM. Reket je 1 KM skuplji od loptice. Koliko košta loptica?', '0,05 KM', '0,10 KM', '0,15 KM', '1,00 KM', 'Reket je 1,05, a loptica 0,05: razlika je tačno 1 KM.'),
      c('Ako 5 mašina za 5 minuta napravi 5 dijelova, za koliko minuta 100 mašina napravi 100 dijelova?', '5', '100', '20', '1', 'Svaka mašina pravi jedan dio za 5 minuta.'),
      c('Lopoč svaki dan udvostruči površinu i za 48 dana prekrije jezero. Kad je prekrio pola jezera?', '47. dana', '24. dana', '12. dana', '36. dana'),
      c('Koliko je 2 na nultu?', '1', '0', '2', 'Nije definisano'),
      c('Kolika je vjerovatnoća da bačeni novčić padne na pismo nakon tri glave zaredom?', '1/2', '1/16', '1/8', '3/4', 'Novčić nema pamćenje. To je „kockarska zabluda“, jedan od razloga zašto kocka uvijek uzima.'),
      c('Kako se zove osobina a + b = b + a?', 'Komutativnost', 'Asocijativnost', 'Distributivnost', 'Simetrala'),
    ],
    number: [n('Koliko stepeni ima puni krug?', 360, 90, 720, 30, '°'), n('Koliko je minuta u jednom danu?', 1440, 400, 3000, 130, 'min'), n('Koliko je 12 na kvadrat?', 144, 50, 300, 12), n('Koliko ivica ima kocka?', 12, 4, 30, 2, 'ivica'), n('Koliko je zbir svih brojeva od 1 do 100?', 5050, 1000, 10000, 450, '', 'Parovi 1+100, 2+99… daju 50 · 101.')],
    tf: [t('Svaki kvadrat je i pravougaonik.', true), t('Broj 1 je prost broj.', false, 'Prost broj ima tačno dva djelioca, a 1 ima samo jedan.'), t('Nula je paran broj.', true, 'Djeljiva je sa 2 bez ostatka.'), t('0,9 je manje od 0,11.', false, '0,9 je isto što i 0,90.'), t('Proizvod dva negativna broja je negativan.', false, 'Minus puta minus daje plus.'), t('Cijena koja poraste 50 % pa padne 50 % vraća se na početak.', false, '100 → 150 → 75.')],
    match: [p('Spoji tijelo ili lik s brojem strana.', ['Trougao', '3 stranice'], ['Petougao', '5 stranica'], ['Šestougao', '6 stranica'], ['Osmougao', '8 stranica']), p('Spoji rimski i arapski broj.', ['IX', '9'], ['XL', '40'], ['XC', '90'], ['CD', '400']), p('Spoji matematičara s djelom.', ['Pitagora', 'Trougao i hipotenuza'], ['Euklid', 'Elementi'], ['El-Harezmi', 'Algebra'], ['Fibonacci', 'Niz 1, 1, 2, 3, 5, 8'])],
    sort: [s('Veće ili manje od 1/2?', ['Manje', 'Veće'], ['2/5', '0,45', '30 %'], ['4/7', '0,6', '75 %']), s('Parno ili neparno?', ['Parno', 'Neparno'], ['7 · 8', '15 + 9', '10²'], ['7 · 9', '12 + 5', '5³'])],
    order: [o('Poredaj od najmanjeg.', ['Hiljadu', '3 nule'], ['Milion', '6 nula'], ['Milijarda', '9 nula'], ['Bilion', '12 nula']), o('Poredaj uglove od najmanjeg.', ['Oštri', 'ispod 90°'], ['Pravi', '90°'], ['Tupi', '90° do 180°'], ['Ispruženi', '180°'])],
    type: [w('Kako se zove najduža stranica pravouglog trougla?', 'hipotenuza'), w('Upiši rimski broj XIV običnim ciframa.', '14'), w('Kako se zove broj iznad razlomačke crte?', 'brojnik')],
    anagram: [r('Lik s tri stranice', 'trougao'), r('Duž od centra kruga do kružnice', 'poluprečnik'), r('Četverougao s jednakim stranicama i pravim uglovima', 'kvadrat'), r('Broj ispod razlomačke crte', 'nazivnik')],
  },
};
