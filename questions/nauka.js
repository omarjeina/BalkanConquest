'use strict';
const { c, n, m, o, t, p, g, s, w, r, u } = require('./pomoc');
module.exports = {
  zivo: {
    name: 'Tijelo i živi svijet',
    choice: [
      c('Koji je najveći organ ljudskog tijela?', 'Koža', 'Jetra', 'Pluća', 'Mozak'), c('Koji organ pumpa krv?', 'Srce', 'Jetra', 'Bubreg', 'Slezena', 'Dnevno otkuca oko 100.000 puta.'),
      c('Šta biljke uzimaju iz zraka za fotosintezu?', 'Ugljik-dioksid', 'Kisik', 'Azot', 'Helij'), c('Koje ćelije prenose kisik krvlju?', 'Crvena krvna zrnca', 'Bijela krvna zrnca', 'Trombociti', 'Neuroni'),
      c('Koja je najbrža kopnena životinja?', 'Gepard', 'Lav', 'Antilopa', 'Konj'), c('Koji se vitamin stvara u koži uz pomoć sunca?', 'Vitamin D', 'Vitamin C', 'Vitamin A', 'Vitamin K'),
      c('Ko je otkrio penicilin?', 'Alexander Fleming', 'Louis Pasteur', 'Marie Curie', 'Robert Koch', 'Primijetio je 1928. da plijesan ubija bakterije.'), c('Protiv čega antibiotici NE djeluju?', 'Protiv virusa', 'Protiv bakterija', 'Protiv upale pluća izazvane bakterijom', 'Protiv streptokoka', 'Zato se ne piju za običnu prehladu i gripu.'),
      c('Koja životinja ima tri srca?', 'Hobotnica', 'Kit', 'Žirafa', 'Kornjača'), c('Gdje je zapisana nasljedna informacija?', 'U DNK', 'U enzimima', 'U šećerima', 'U vodi'),
    ],
    number: [n('Koliko kostiju ima odrastao čovjek?', 206, 50, 500, 30, 'kostiju', 'Beba ih ima oko 300, pa dio sraste.'), n('Koliko je hromosoma u običnoj ljudskoj ćeliji?', 46, 10, 100, 7, 'hromosoma'), n('Koliko nogu ima pauk?', 8, 2, 20, 1, 'nogu'), n('Koliko postotaka ljudskog tijela čini voda, približno?', 60, 10, 95, 9, '%'), n('Koliko stalnih zuba ima odrastao čovjek, s umnjacima?', 32, 10, 60, 4, 'zuba')],
    tf: [t('Kitovi su ribe.', false, 'Kitovi su sisari i udišu zrak.'), t('Čovjek koristi samo 10 % mozga.', false, 'To je mit. Snimci pokazuju da koristimo cijeli mozak.'), t('Pčele su važni oprašivači hrane koju jedemo.', true), t('Šišmiši su jedini sisari koji zaista lete.', true), t('Kosa i nokti građeni su od keratina.', true)],
    sort: [s('Sisar ili ptica?', ['Sisar', 'Ptica'], ['Delfin', 'Šišmiš', 'Kengur'], ['Pingvin', 'Noj', 'Sova']), s('Voće ili povrće, po botanici?', ['Plod (botanički voće)', 'Drugi dio biljke'], ['Paradajz', 'Krastavac', 'Tikva'], ['Mrkva', 'Špinat', 'Karfiol'], 'Plod nastaje iz cvijeta i nosi sjemenke.')],
    match: [p('Spoji organ s ulogom.', ['Pluća', 'Disanje'], ['Bubrezi', 'Filtriranje krvi'], ['Želudac', 'Varenje'], ['Mozak', 'Upravljanje tijelom']), p('Spoji nauku s predmetom.', ['Botanika', 'Biljke'], ['Zoologija', 'Životinje'], ['Geologija', 'Stijene i Zemlja'], ['Astronomija', 'Svemir'])],
    multi: [g('Koje životinje su gmizavci?', ['Zmija', 'Kornjača', 'Krokodil'], ['Žaba', 'Daždevnjak', 'Som'], 'Žabe i daždevnjaci su vodozemci.'), g('Šta od ovoga čuva zdravlje?', ['Dovoljno sna', 'Pranje ruku', 'Kretanje'], ['Pušenje', 'Previše šećera', 'Energetska pića umjesto sna'])],
    type: [w('Kako se zove proces kojim biljke uz svjetlost prave hranu?', 'fotosinteza'), w('Koji plin udišemo da bismo živjeli?', ['kisik', 'kiseonik', 'oksigen', 'O2'])],
    anagram: [r('Insekt koji pravi med', 'pčela'), r('Nauka o životu', 'biologija'), r('Nevidljiva sitna živa bića, neka korisna, neka štetna', 'bakterije')],
    clues: [u(['Živim u košnici.', 'Plesom pokazujem drugima gdje je cvijeće.', 'Po meni je nazvana 16. sura Kur’ana, En-Nahl.', 'Pravim med.'], 'Pčela', 'Mrav', 'Leptir', 'Osa')],
  },
  svemir: {
    name: 'Fizika, hemija i svemir',
    choice: [
      c('Koja je planeta najveća u Sunčevom sistemu?', 'Jupiter', 'Saturn', 'Neptun', 'Zemlja'), c('Koja je planeta najbliža Suncu?', 'Merkur', 'Venera', 'Mars', 'Zemlja'), c('Ko je prvi čovjek u svemiru?', 'Jurij Gagarin', 'Neil Armstrong', 'Buzz Aldrin', 'Valentina Tereškova', 'Obletio je Zemlju 12. aprila 1961.'),
      c('Koji je hemijski simbol za zlato?', 'Au', 'Ag', 'Zl', 'Go', 'Od latinskog „aurum“.'), c('Šta je H₂O?', 'Voda', 'Vodonik', 'Kisik', 'So'), c('Ko je formulisao zakon gravitacije?', 'Isaac Newton', 'Albert Einstein', 'Galileo Galilei', 'Nikola Tesla'),
      c('Koji je element najzastupljeniji u svemiru?', 'Vodonik', 'Helij', 'Kisik', 'Ugljik'), c('Koja je jedinica za električni napon?', 'Volt', 'Amper', 'Vat', 'Om'), c('Ko je jedina osoba s Nobelovim nagradama iz dvije različite prirodne nauke?', 'Marie Curie', 'Albert Einstein', 'Linus Pauling', 'Niels Bohr', 'Dobila ih je za fiziku 1903. i hemiju 1911.'),
      c('Zašto je nebo plavo?', 'Zrak jače raspršuje plavu svjetlost', 'Odražava boju mora', 'Ozon je plav', 'Svemir je plav'),
    ],
    number: [n('Koliko je stepeni Celzija apsolutna nula, zaokruženo i bez minusa?', 273, 50, 600, 30, '°C ispod nule'), n('Koje su godine ljudi prvi put kročili na Mjesec?', 1969, 1930, 2000, 5), n('Koliko planeta ima Sunčev sistem?', 8, 3, 20, 1, 'planeta'), n('Koliko približno minuta svjetlosti treba od Sunca do Zemlje?', 8, 1, 60, 4, 'min'), n('Kolika je brzina zvuka u zraku, približno?', 343, 50, 1000, 50, 'm/s')],
    tf: [t('U vakuumu se zvuk ne širi.', true, 'Zvuku treba sredstvo, na primjer zrak ili voda.'), t('Mjesec sija vlastitom svjetlošću.', false, 'Odražava Sunčevu svjetlost.'), t('Led je gušći od tekuće vode.', false, 'Rjeđi je, zato pluta.'), t('Sunce je zvijezda.', true), t('Kineski zid se lahko vidi s Mjeseca golim okom.', false, 'To je mit.'), t('Dijamant i grafit su građeni od istog elementa.', true, 'Oba su ugljik, samo drugačije složen.')],
    order: [o('Poredaj planete od najbliže Suncu.', ['Merkur', '1.'], ['Venera', '2.'], ['Mars', '4.'], ['Saturn', '6.']), o('Poredaj po brzini, od najsporijeg.', ['Čovjek u trku', 'do 45 km/h'], ['Voz velikih brzina', 'oko 300 km/h'], ['Zvuk', 'oko 1235 km/h'], ['Svjetlost', '300.000 km/s']), o('Poredaj od najmanjeg.', ['Atom', 'najmanji'], ['Molekula vode', 'tri atoma'], ['Bakterija', 'oko 1 µm'], ['Zrno pijeska', 'oko 1 mm'])],
    match: [p('Spoji simbol i element.', ['Fe', 'Željezo'], ['Na', 'Natrij'], ['O', 'Kisik'], ['Ag', 'Srebro']), p('Spoji veličinu i jedinicu.', ['Sila', 'Njutn'], ['Snaga', 'Vat'], ['Otpor', 'Om'], ['Pritisak', 'Paskal']), p('Spoji naučnika i otkriće.', ['Einstein', 'Teorija relativnosti'], ['Tesla', 'Izmjenični motor'], ['Mendeljejev', 'Periodni sistem'], ['Ibn el-Hejsem', 'Optika'])],
    multi: [g('Koje planete imaju prstenove?', ['Saturn', 'Uran', 'Neptun'], ['Merkur', 'Venera', 'Mars'], 'I Jupiter ima tanke prstenove.'), g('Šta su plinovi na sobnoj temperaturi?', ['Azot', 'Helij', 'Kisik'], ['Živa', 'Željezo', 'Sumpor'])],
    sort: [s('Provodi li struju dobro?', ['Provodnik', 'Izolator'], ['Bakar', 'Aluminij', 'Srebro'], ['Guma', 'Staklo', 'Suho drvo'])],
    type: [w('Koju planetu zovemo „crvena planeta“?', 'Mars'), w('Kako se zove sila koja nas drži na Zemlji?', ['gravitacija', 'sila teža', 'teža']), w('Na koliko stepeni Celzija ključa voda na nivou mora?', '100')],
    anagram: [r('Zemljin prirodni pratilac', 'mjesec'), r('Uređaj za posmatranje zvijezda', 'teleskop')],
    clues: [u(['Rođen sam u Smiljanu 1856.', 'Radio sam kod Edisona, pa smo se razišli.', 'Zalagao sam se za izmjeničnu struju.', 'Po meni se zove jedinica za magnetnu indukciju.'], 'Nikola Tesla', 'Mihajlo Pupin', 'Michael Faraday', 'Guglielmo Marconi'), u(['Oko mene kruži najmanje 80 mjeseci.', 'Rjeđi sam od vode.', 'Jedan od mojih mjeseci je Titan.', 'Poznat sam po velikim prstenovima.'], 'Saturn', 'Jupiter', 'Uran', 'Mars')],
    map: [m('Gdje je kosmodrom Bajkonur, s kojeg je poletio Gagarin?', 'Bajkonur, Kazahstan', 63.3, 45.9), m('Odakle su poletjele misije Apollo?', 'Cape Canaveral, Florida', -80.6, 28.5)],
  },
};
