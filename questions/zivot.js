'use strict';
const { c, n, o, t, p, g, s, w, r } = require('./pomoc');
module.exports = {
  pomoc: {
    name: 'Zdravlje i prva pomoć',
    choice: [
      c('Koji je broj hitne pomoći u Bosni i Hercegovini?', '124', '122', '123', '121', '122 je policija, 123 vatrogasci, a 121 civilna zaštita.'), c('Šta prvo uraditi kad naiđeš na nesreću?', 'Provjeriti je li mjesto sigurno za tebe', 'Odmah pomjeriti povrijeđenog', 'Dati povrijeđenom vodu', 'Snimiti video', 'Ako i ti nastradaš, niko neće pomoći.'),
      c('Čime se hladi svježa opekotina?', 'Mlakom ili hladnom tekućom vodom', 'Ledom direktno na kožu', 'Pastom za zube', 'Puterom', 'Hladi se oko 20 minuta. Led i kućni premazi mogu pogoršati ozljedu.'), c('Kako se zaustavlja jako krvarenje iz ruke?', 'Čvrstim direktnim pritiskom na ranu', 'Ispiranjem toplom vodom', 'Masiranjem', 'Vađenjem zabodenog predmeta', 'Zaboden predmet se ne vadi, jer može zatvarati krvni sud.'),
      c('U koji položaj staviti osobu koja je bez svijesti, a diše normalno?', 'U bočni položaj', 'Na leđa s jastukom', 'U sjedeći položaj', 'Na stomak', 'Tako se ne može ugušiti jezikom ili povraćanjem.'), c('Šta su česti znaci moždanog udara?', 'Iskrivljeno lice, slaba ruka, nejasan govor', 'Svrab i osip', 'Kihanje i suze', 'Bol u koljenu', 'Svaka minuta je važna: odmah zovi 124.'),
      c('Šta gasi ulje koje se zapalilo u tavi?', 'Poklopac i gašenje ringle', 'Voda', 'Brašno', 'Puhanje', 'Voda na vrelom ulju izaziva eksplozivan plamen.'),
    ],
    number: [n('Koliko sati sna se preporučuje tinejdžeru, najmanje?', 8, 2, 14, 1, 'sati', 'Preporuka je 8 do 10 sati.'), n('Koliko se pritisaka na grudni koš daje u minuti pri oživljavanju, najmanje?', 100, 20, 250, 15, 'pritisaka', 'Preporučuje se 100 do 120 u minuti.'), n('Koliko najmanje sekundi treba prati ruke sapunom?', 20, 2, 90, 7, 'sekundi')],
    tf: [t('Osobi bez svijesti treba dati vodu.', false, 'Može se ugušiti.'), t('Kod jakog krvarenja iz nosa glava se naginje naprijed.', true, 'Glava unazad šalje krv u grlo.'), t('Antibiotike smiješ prestati piti čim se osjećaš bolje, bez pitanja ljekara.', false, 'O trajanju terapije odlučuje ljekar.'), t('Hitne službe u većini Evrope možeš dobiti i na 112.', true), t('Pojas treba vezati i na zadnjem sjedištu.', true)],
    order: [o('Poredaj korake oživljavanja odrasle osobe.', ['Provjeri sigurnost', '1.'], ['Provjeri svijest i disanje', '2.'], ['Pozovi 124', '3.'], ['Počni pritiske na grudi', '4.'])],
    match: [p('Spoji broj i službu u BiH.', ['122', 'Policija'], ['123', 'Vatrogasci'], ['124', 'Hitna pomoć'], ['121', 'Civilna zaštita'])],
    type: [w('Upiši broj hitne pomoći u BiH.', '124'), w('Upiši broj vatrogasaca u BiH.', '123')],
    anagram: [r('Njime se zatvara mala rana', 'flaster'), r('Ono čime previjaš ranu', 'zavoj')],
  },
  snalazenje: {
    name: 'Novac i svakodnevica',
    choice: [
      c('Šta je budžet domaćinstva?', 'Plan prihoda i troškova', 'Spisak dugova prijatelja', 'Kartica za popuste', 'Vrsta kredita'), c('Kako prepoznati prevaru u poruci?', 'Požuruje te i traži lozinku ili podatke kartice', 'Piše tvoje ime', 'Stigla je ujutro', 'Nema emotikona', 'Banka nikad ne traži PIN ili lozinku porukom.'),
      c('Šta pri dolasku na pješački prelaz vozač mora?', 'Propustiti pješake', 'Zatrubiti i proći', 'Ubrzati', 'Upaliti duga svjetla'), c('Šta znači oznaka „upotrijebiti do“ na mesu?', 'Nakon tog datuma nije sigurno jesti', 'Tada je najukusnije', 'To je datum pakovanja', 'Tada pojeftini', '„Najbolje upotrijebiti do“ je blaže i odnosi se na kvalitet.'),
      c('Koja je lozinka najsigurnija?', 'Duga fraza od više nasumičnih riječi', 'Ime i godina rođenja', '12345678', 'qwerty123'), c('Gdje se bacaju stare baterije?', 'U posebne kontejnere za baterije', 'U kućni otpad', 'U papir', 'U WC šolju', 'Sadrže teške metale koji truju tlo i vodu.'),
      c('Šta je kamata na kredit?', 'Cijena pozajmljenog novca', 'Nagrada za štednju', 'Porez na platu', 'Popust'),
    ],
    number: [n('Na koliko stepeni treba držati frižider?', 4, 0, 20, 2, '°C'), n('Koliko najviše km/h se smije voziti u naselju u BiH, ako znak ne kaže drugačije?', 50, 20, 130, 8, 'km/h')],
    tf: [t('Plastična kesa se u prirodi razgradi za nekoliko dana.', false, 'Potrebne su decenije ili stotine godina.'), t('Uređaj u stanju pripravnosti i dalje troši struju.', true), t('LED sijalica troši manje od klasične.', true, 'Za isto svjetlo troši i do 80 % manje.'), t('Javni wifi je uvijek siguran za plaćanje.', false)],
    sort: [s('U koji kontejner?', ['Papir', 'Plastika'], ['Novine', 'Kartonska kutija', 'Sveska'], ['Boca od vode', 'Flaša šampona', 'Čaša od jogurta']), s('Potreba ili želja?', ['Potreba', 'Želja'], ['Hrana', 'Stanovanje', 'Lijekovi'], ['Novi model telefona', 'Markirane patike', 'Pretplata za igrice'])],
    multi: [g('Šta nikad ne treba dijeliti putem interneta?', ['PIN kartice', 'Lozinku', 'Kod iz SMS-a'], ['Recept za pitu', 'Vremensku prognozu', 'Naziv knjige'])],
    match: [p('Spoji jedinicu i primjenu.', ['Kilovat-sat', 'Potrošnja struje'], ['Litar', 'Mlijeko'], ['Kilogram', 'Brašno'], ['Kvadratni metar', 'Veličina stana'])],
    anagram: [r('Novac koji ostaviš sa strane', 'štednja'), r('Ponovna upotreba otpada', 'reciklaža'), r('Dokument za putovanje u inostranstvo', 'pasoš')],
  },
};
