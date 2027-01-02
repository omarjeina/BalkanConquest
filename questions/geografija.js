'use strict';
const { c, n, m, o, t, p, g, s, w, r, u, slika } = require('./pomoc');
// Zastave se crtaju iz pruga i krugova: [smjer, boje, dodatak].
const Z = (dir, cols, extra = '') => `<svg viewBox="0 0 180 120" role="img" aria-label="Zastava">${cols.map((x, i) => { const [col, part = 1] = [].concat(x), sum = cols.reduce((a, y) => a + ([].concat(y)[1] || 1), 0), at = cols.slice(0, i).reduce((a, y) => a + ([].concat(y)[1] || 1), 0); return dir === 'v' ? `<path fill="${col}" d="M${180 * at / sum} 0h${180 * part / sum + .5}v120h-${180 * part / sum + .5}z"/>` : `<path fill="${col}" d="M0 ${120 * at / sum}h180v${120 * part / sum + .5}H0z"/>`; }).join('')}${extra}</svg>`;
const zast = (img, ...a) => slika(img, c('Čija je ovo zastava?', ...a));
const star = (x, y, rr, col) => `<path fill="${col}" d="M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? rr * .382 : rr; return (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); }).join('L')}Z"/>`;
module.exports = {
  drzave: {
    name: 'Države i gradovi',
    choice: [
      zast(Z('v', ['#002654', '#fff', '#CE1126']), 'Francuska', 'Nizozemska', 'Italija', 'Rusija'), zast(Z('v', ['#008C45', '#F4F5F0', '#CD212A']), 'Italija', 'Irska', 'Meksiko', 'Mađarska'),
      zast(Z('h', ['#000', '#DD0000', '#FFCE00']), 'Njemačka', 'Belgija', 'Uganda', 'Austrija'), zast(Z('h', ['#fff'], '<circle cx="90" cy="60" r="36" fill="#BC002D"/>'), 'Japan', 'Bangladeš', 'Južna Koreja', 'Palau'),
      zast(Z('h', ['#006A4E'], '<circle cx="81" cy="60" r="36" fill="#F42A41"/>'), 'Bangladeš', 'Japan', 'Pakistan', 'Maroko'), zast(Z('v', ['#169B62', '#fff', '#FF883E']), 'Irska', 'Obala Slonovače', 'Italija', 'Indija'),
      zast(Z('h', ['#EE1C25'], star(36, 36, 20, '#FFFF00') + star(66, 14, 7, '#FFFF00') + star(78, 28, 7, '#FFFF00') + star(78, 46, 7, '#FFFF00') + star(66, 60, 7, '#FFFF00')), 'Kina', 'Vijetnam', 'Turska', 'Sjeverna Koreja'),
      zast(Z('h', ['#E30A17'], '<circle cx="66" cy="60" r="30" fill="#fff"/><circle cx="74" cy="60" r="24" fill="#E30A17"/>' + star(106, 60, 15, '#fff')), 'Turska', 'Tunis', 'Maroko', 'Azerbejdžan'),
      zast(Z('h', ['#CE1126', '#fff']), 'Indonezija', 'Poljska', 'Austrija', 'Danska', 'Poljska zastava ima iste boje obrnutim redom.'), zast(Z('h', ['#ED2939', '#fff', '#ED2939']), 'Austrija', 'Poljska', 'Danska', 'Letonija'),
      zast(Z('h', [['#FCD116', 2], '#003893', '#CE1126']), 'Kolumbija', 'Rumunija', 'Venecuela', 'Peru'), zast(Z('h', ['#DA251D'], star(90, 60, 38, '#FF0')), 'Vijetnam', 'Kina', 'Kuba', 'Somalija'),
      zast(Z('h', ['#4189DD'], star(90, 60, 32, '#fff')), 'Somalija', 'Izrael', 'Grčka', 'Argentina'),
      c('Koji je glavni grad Australije?', 'Canberra', 'Sydney', 'Melbourne', 'Perth', 'Izabrana je kao kompromis između Sydneyja i Melbournea.'),
      c('Koji je glavni grad Kanade?', 'Ottawa', 'Toronto', 'Montreal', 'Vancouver'), c('Koji je glavni grad Turske?', 'Ankara', 'Istanbul', 'Izmir', 'Bursa'),
      c('Koji je glavni grad Brazila?', 'Brasília', 'Rio de Janeiro', 'São Paulo', 'Salvador', 'Sagrađena je planski i postala glavni grad 1960.'),
      c('Koja je najmanja država na svijetu po površini?', 'Vatikan', 'Monako', 'San Marino', 'Malta'), c('Koja je država najveća po površini?', 'Rusija', 'Kanada', 'Kina', 'SAD'),
      c('Koja muslimanska zemlja ima najviše stanovnika?', 'Indonezija', 'Egipat', 'Saudijska Arabija', 'Turska'), c('U kojoj je državi Maču Pikču?', 'U Peruu', 'U Meksiku', 'U Čileu', 'U Boliviji'),
    ],
    map: [m('Gdje je Mekka?', 'Mekka, Saudijska Arabija', 39.8, 21.4), m('Gdje je Sarajevo?', 'Sarajevo, BiH', 18.4, 43.9), m('Gdje je Tokio?', 'Tokio, Japan', 139.7, 35.7), m('Gdje je Kairo?', 'Kairo, Egipat', 31.2, 30), m('Gdje je Buenos Aires?', 'Buenos Aires, Argentina', -58.4, -34.6),
      m('Gdje je Sydney?', 'Sydney, Australija', 151.2, -33.9), m('Gdje je Nairobi?', 'Nairobi, Kenija', 36.8, -1.3), m('Gdje je Jakarta?', 'Jakarta, Indonezija', 106.8, -6.2), m('Gdje je Delhi?', 'Delhi, Indija', 77.2, 28.6), m('Gdje je Meksiko Siti?', 'Meksiko Siti', -99.1, 19.4),
      m('Gdje je Lagos, najveći grad Nigerije?', 'Lagos, Nigerija', 3.4, 6.5), m('Gdje je London?', 'London', -0.1, 51.5), m('Gdje je Moskva?', 'Moskva', 37.6, 55.8), m('Gdje je Reykjavik?', 'Reykjavik, Island', -21.9, 64.1), m('Gdje je Jerusalem (Kuds)?', 'Jerusalem', 35.2, 31.8), m('Gdje je Samarkand?', 'Samarkand, Uzbekistan', 67, 39.7), m('Gdje je Cape Town?', 'Cape Town, Južna Afrika', 18.4, -33.9), m('Gdje je Maču Pikču?', 'Maču Pikču, Peru', -72.5, -13.2)],
    match: [p('Spoji državu i glavni grad.', ['Maroko', 'Rabat'], ['Norveška', 'Oslo'], ['Peru', 'Lima'], ['Pakistan', 'Islamabad']), p('Spoji državu i glavni grad.', ['Malezija', 'Kuala Lumpur'], ['Švicarska', 'Bern'], ['Kenija', 'Nairobi'], ['Čile', 'Santiago']), p('Spoji državu i valutu.', ['Japan', 'Jen'], ['Indija', 'Rupija'], ['Poljska', 'Zlot'], ['BiH', 'Konvertibilna marka']), p('Spoji grad i znamenitost.', ['Agra', 'Tadž Mahal'], ['Petra', 'Grad uklesan u stijenu'], ['Giza', 'Piramide'], ['Pariz', 'Eiffelov toranj'])],
    multi: [g('Koje države izlaze na Jadransko more?', ['Albanija', 'Crna Gora', 'Italija'], ['Srbija', 'Bugarska', 'Rumunija'], 'I BiH ima izlaz kod Neuma.'), g('Koje su države u Africi?', ['Senegal', 'Čad', 'Gana'], ['Jemen', 'Surinam', 'Nepal'])],
    sort: [s('Na kojem je kontinentu?', ['Afrika', 'Azija'], ['Etiopija', 'Mali', 'Bocvana'], ['Vijetnam', 'Oman', 'Kirgistan']), s('Ima more ili ga nema?', ['Ima izlaz na more', 'Nema izlaz na more'], ['BiH', 'Peru', 'Poljska'], ['Austrija', 'Mongolija', 'Bolivija'])],
    type: [w('Koji je glavni grad Egipta?', ['Kairo', 'Cairo']), w('Koji je glavni grad Španije?', 'Madrid'), w('U kojem gradu BiH izlazi na more?', 'Neum'), w('Koji je glavni grad Saudijske Arabije?', ['Rijad', 'Riyadh'])],
    clues: [u(['Ležim na dva kontinenta.', 'Nekad sam se zvao Bizant, pa Konstantinopol.', 'Kroz mene prolazi Bosfor.', 'U meni su Aja Sofija i Plava džamija.'], 'Istanbul', 'Ankara', 'Atina', 'Kairo'), u(['Imam oblik čizme.', 'U meni su dvije male države.', 'Vezuv i Etna su moji vulkani.', 'Glavni grad mi je Rim.'], 'Italija', 'Grčka', 'Španija', 'Portugal')],
    anagram: [r('Glavni grad Njemačke', 'berlin'), r('Država piramida', 'egipat'), r('Država s javorovim listom na zastavi', 'kanada')],
  },
  priroda: {
    name: 'Kopno, mora i klima',
    choice: [
      c('Koja je najviša planina na svijetu iznad nivoa mora?', 'Mount Everest', 'K2', 'Kilimandžaro', 'Mont Blanc'), c('Koji je okean najveći?', 'Tihi', 'Atlantski', 'Indijski', 'Arktički', 'Tihi okean je veći od cijelog kopna zajedno.'),
      c('Koja je najveća vrela pustinja na svijetu?', 'Sahara', 'Gobi', 'Kalahari', 'Atakama'), c('Koji kanal spaja Sredozemno i Crveno more?', 'Suecki', 'Panamski', 'Kilski', 'Korintski', 'Otvoren je 1869.'),
      c('Zašto postoje godišnja doba?', 'Zbog nagiba Zemljine ose', 'Zbog udaljenosti od Sunca', 'Zbog Mjeseca', 'Zbog okeanskih struja', 'Zemlja je Suncu najbliža početkom januara, kad je kod nas zima.'),
      c('Koji je najdublji poznati dio okeana?', 'Marijanska brazda', 'Portorikanska brazda', 'Tonga', 'Crno more'), c('Koji plin iz zraka najviše doprinosi globalnom zagrijavanju zbog ljudskih aktivnosti?', 'Ugljik-dioksid', 'Kisik', 'Azot', 'Argon'),
      c('Šta mjeri Richterova skala?', 'Jačinu zemljotresa', 'Brzinu vjetra', 'Temperaturu mora', 'Vlažnost zraka'),
    ],
    number: [n('Koliko je metara visok Mount Everest, približno?', 8849, 5000, 12000, 500, 'm'), n('Koliko je postotaka Zemlje pokriveno vodom, približno?', 71, 20, 100, 7, '%'), n('Koliko je metara visok Maglić, najviši vrh BiH?', 2386, 1000, 4500, 220, 'm'), n('Koliko kontinenata ima po najčešćoj podjeli?', 7, 2, 15, 1, 'kontinenata')],
    tf: [t('Bajkalsko jezero je najdublje na svijetu.', true, 'Duboko je oko 1642 metra i čuva oko petinu tekuće slatke vode.'), t('Antarktik je zvanično pustinja.', true, 'Padavina je vrlo malo, pa je to najveća hladna pustinja.'), t('Nil teče od sjevera prema jugu.', false, 'Teče prema sjeveru, u Sredozemno more.'), t('Grenland je veći od Afrike.', false, 'Afrika je oko 14 puta veća. Vara nas projekcija karte, i ova na kojoj igraš!'), t('Slana voda čini većinu vode na Zemlji.', true, 'Oko 97 %.'), t('Kad je kod nas ljeto, u Australiji je zima.', true)],
    map: [m('Gdje je Mount Everest?', 'Himalaji', 86.9, 28), m('Gdje je Bajkalsko jezero?', 'Bajkal, Rusija', 108, 53.5), m('Gdje je Panamski kanal?', 'Panama', -79.7, 9.1), m('Gdje je Suecki kanal?', 'Suec, Egipat', 32.5, 30.5), m('Gdje je Kilimandžaro?', 'Kilimandžaro, Tanzanija', 37.4, -3.1), m('Gdje je ušće Amazona?', 'Ušće Amazona, Brazil', -50, 0), m('Gdje je Veliki koraljni greben?', 'Uz istočnu obalu Australije', 147, -18), m('Gdje je pustinja Gobi?', 'Gobi, Mongolija i Kina', 104, 43), m('Gdje je Gibraltar?', 'Gibraltar', -5.4, 36.1)],
    order: [o('Poredaj okeane od najvećeg.', ['Tihi', '1.'], ['Atlantski', '2.'], ['Indijski', '3.'], ['Arktički', '5.']), o('Poredaj vrhove od najnižeg.', ['Maglić', '2386 m'], ['Mont Blanc', 'oko 4806 m'], ['Kilimandžaro', '5895 m'], ['Everest', '8849 m']), o('Poredaj kontinente od najvećeg.', ['Azija', '44 mil. km²'], ['Afrika', '30 mil. km²'], ['Sjeverna Amerika', '24 mil. km²'], ['Evropa', '10 mil. km²'])],
    match: [p('Spoji rijeku s kontinentom.', ['Nil', 'Afrika'], ['Amazon', 'Južna Amerika'], ['Misisipi', 'Sjeverna Amerika'], ['Jangce', 'Azija']), p('Spoji grad BiH s rijekom.', ['Mostar', 'Neretva'], ['Sarajevo', 'Miljacka'], ['Banja Luka', 'Vrbas'], ['Bihać', 'Una'])],
    multi: [g('Koje rijeke teku kroz BiH ili njenom granicom?', ['Drina', 'Una', 'Neretva'], ['Morava', 'Rajna', 'Tisa']), g('Koji su izvori energije obnovljivi?', ['Sunce', 'Vjetar', 'Voda'], ['Nafta', 'Ugalj', 'Zemni plin'])],
    type: [w('Koja je najduža rijeka Južne Amerike?', ['Amazon', 'Amazona']), w('Kako se zove crta koja Zemlju dijeli na sjevernu i južnu poluloptu?', ['ekvator', 'polutar'])],
    anagram: [r('Planina koja izbacuje lavu', 'vulkan'), r('Kopno okruženo vodom sa tri strane', 'poluotok'), r('Podrhtavanje tla', 'zemljotres')],
    clues: [u(['Nemam stalnih stanovnika.', 'Preko mene prelaze svi meridijani.', 'Na meni žive carski pingvini.', 'Prekriva me ogroman ledeni pokrov.'], 'Antarktik', 'Grenland', 'Arktik', 'Sibir')],
  },
};
