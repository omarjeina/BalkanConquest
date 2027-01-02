'use strict';
const { c, n, o, t, p, g, s, w, r, u } = require('./pomoc');
module.exports = {
  jezik: {
    name: 'Bosanski jezik',
    choice: [
      c('Kako se pravilno piše?', 'ne znam', 'neznam', 'ne-znam', 'neZnam', 'Niječna riječca „ne“ piše se odvojeno od glagola, osim neću, nemam, nemoj i nisam.'), c('Kako se pravilno piše?', 'sljedeći', 'slijedeći', 'sledeći', 'sljedeci'),
      c('Koliko padeža ima bosanski jezik?', '7', '5', '6', '8'), c('Koji padež odgovara na pitanja „koga?“ i „čega?“', 'Genitiv', 'Dativ', 'Akuzativ', 'Lokativ'), c('Koja je vrsta riječi „brzo“ u rečenici „Brzo trči“?', 'Prilog', 'Pridjev', 'Imenica', 'Prijedlog'),
      c('Kako se pravilno piše?', 'uopće', 'uopče', 'u opće', 'uobče'), c('Šta znači turcizam „merak“?', 'Užitak', 'Tuga', 'Žurba', 'Novac'), c('Šta znači „avlija“?', 'Dvorište', 'Krov', 'Prozor', 'Podrum'), c('Koje riječi imaju suprotno značenje?', 'Antonimi', 'Sinonimi', 'Homonimi', 'Akronimi'),
      c('Koja je riječ posuđena iz arapskog i znači „trgovačka radnja“?', 'Dućan', 'Kiosk', 'Butik', 'Market'),
    ],
    number: [n('Koliko slova ima bosanska latinica?', 30, 10, 50, 3, 'slova'), n('Koliko samoglasnika ima bosanski jezik?', 5, 1, 15, 1, 'samoglasnika')],
    tf: [t('Imena naroda, kao Bosanac, pišu se velikim slovom.', true), t('Imena mjeseci u bosanskom pišemo velikim slovom.', false, 'Januar, februar i ostali pišu se malim slovom.'), t('„Sa“ se piše ispred riječi koje počinju sa s, š, z ili ž.', true, 'Na primjer: sa sestrom, ali s bratom.'), t('Riječ „bi“ u „mi bismo“ mijenja se po licima.', true, 'Ja bih, ti bi, on bi, mi bismo, vi biste, oni bi.')],
    match: [p('Spoji riječ i značenje.', ['Pendžer', 'Prozor'], ['Čaršija', 'Gradsko tržište'], ['Komšija', 'Susjed'], ['Jorgan', 'Pokrivač']), p('Spoji riječ i sinonim.', ['Hrabar', 'Odvažan'], ['Lijep', 'Krasan'], ['Brz', 'Hitar'], ['Pametan', 'Mudar'])],
    sort: [s('Kako se piše?', ['Spojeno', 'Odvojeno'], ['neću', 'nemam', 'nisam'], ['ne mogu', 'ne radim', 'ne dam']), s('Imenica ili glagol?', ['Imenica', 'Glagol'], ['Trčanje', 'Nada', 'Znanje'], ['Pisati', 'Gledamo', 'Uče'])],
    multi: [g('Koje su riječi pravilno napisane?', ['vjerovatno', 'odjednom', 'zauvijek'], ['ne mam', 'nebih', 'svugdi'])],
    type: [w('Množina od „čovjek“?', 'ljudi'), w('Kako glasi prvo lice: „Ja … (htjeti) doći“, kratki oblik?', ['ću', 'cu'])],
    anagram: [r('Osoba koja živi u kući do tvoje', 'komšija'), r('Knjiga s objašnjenjima riječi', 'rječnik')],
  },
  knjige: {
    name: 'Književnost',
    choice: [
      c('Ko je napisao „Kameni spavač“?', 'Mak Dizdar', 'Meša Selimović', 'Ivo Andrić', 'Abdulah Sidran'), c('Ko je napisao roman „Tvrđava“?', 'Meša Selimović', 'Ivo Andrić', 'Branko Ćopić', 'Dževad Karahasan'), c('Ko je napisao „Orlovi rano lete“?', 'Branko Ćopić', 'Ahmet Hromadžić', 'Mato Lovrak', 'Ivan Kušan'),
      c('Ko je autor „Romea i Julije“?', 'William Shakespeare', 'Molière', 'Dante Alighieri', 'Goethe'), c('Ko je napisao „Starac i more“?', 'Ernest Hemingway', 'Mark Twain', 'Jack London', 'Herman Melville'), c('Ko je napisao „Zločin i kaznu“?', 'Fjodor Dostojevski', 'Lav Tolstoj', 'Anton Čehov', 'Nikolaj Gogolj'),
      c('Čije su „Bilješke iz zatvora“ nastale u fočanskom zatvoru?', 'Alija Izetbegović', 'Husein Đozo', 'Mak Dizdar', 'Nedžad Ibrišimović', '„Bilješke“ su nastajale u fočanskom zatvoru od 1983. do 1988.'),
      c('Koja zbirka priča uključuje Aladina i Ali-babu?', 'Hiljadu i jedna noć', 'Basne', 'Panćatantra', 'Dekameron'), c('Ko je autor „1984“ i „Životinjske farme“?', 'George Orwell', 'Aldous Huxley', 'Ray Bradbury', 'Jules Verne'), c('Ko je perzijski pjesnik „Mesnevije“, sahranjen u Konji?', 'Dželaluddin Rumi', 'Hafiz Širazi', 'Omer Hajjam', 'Sadi'),
    ],
    tf: [t('Haiku je kratka japanska pjesma.', true), t('Sonet ima 14 stihova.', true), t('„Na Drini ćuprija“ govori o mostu u Mostaru.', false, 'Govori o mostu u Višegradu.'), t('Basne često imaju pouku.', true)],
    match: [p('Spoji djelo i autora.', ['Don Kihot', 'Cervantes'], ['Hamlet', 'Shakespeare'], ['Rat i mir', 'Tolstoj'], ['Mali princ', 'Saint-Exupéry']), p('Spoji domaće djelo i autora.', ['Ponornica', 'Skender Kulenović'], ['Derviš i smrt', 'Meša Selimović'], ['Prokleta avlija', 'Ivo Andrić'], ['Kameni spavač', 'Mak Dizdar'])],
    type: [w('Kako se preziva autor „Derviša i smrti“?', ['Selimović', 'Meša Selimović'])],
    clues: [u(['Rođen sam u Stocu 1917.', 'Inspirisali su me natpisi sa stećaka.', 'Napisao sam pjesmu „Modra rijeka“.', 'Moja najpoznatija zbirka je „Kameni spavač“.'], 'Mak Dizdar', 'Aleksa Šantić', 'Musa Ćazim Ćatić', 'Izet Sarajlić'), u(['Napisao me francuski pilot.', 'Dolazim s malog asteroida.', 'Volim jednu ružu.', 'Lisica me naučila da se samo srcem dobro vidi.'], 'Mali princ', 'Petar Pan', 'Pinokio', 'Alisa')],
    anagram: [r('Duga prozna knjiga', 'roman'), r('Kratka priča sa životinjama i poukom', 'basna')],
    order: [o('Poredaj djela od najstarijeg.', ['Ilijada', '8. st. pr. n. e.'], ['Don Kihot', '1605.'], ['Zločin i kazna', '1866.'], ['Derviš i smrt', '1966.'])],
  },
};
