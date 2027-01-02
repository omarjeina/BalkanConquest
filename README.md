# Svjetska osvajanja

Kviz strategija za 2 do 8 igrača na karti svijeta. Osam izmišljenih imperija, pet vrsta jedinica, 11 načina odgovaranja i 10 tema. Partija traje najviše 10, 15, 20 ili 30 minuta, a botovi popunjavaju prazna mjesta. Uputstvo za igranje je u samoj igri (dugme `?`).

Ovo je dodatna verzija na grani `globalna-verzija`. Prva igra, Balkanska osvajanja, ostaje na grani `main`.

## Na laptopu, za društvo na istom wifiju

    git switch globalna-verzija
    node server.js

Treba samo Node.js 18 ili noviji. Nema instalacije paketa i radi bez interneta. Otvori adresu iz terminala, napravi sobu, a ostali skeniraju QR kod.

- Ako telefoni ne mogu otvoriti stranicu, propusti port: `sudo ufw allow 7777/tcp`. Gostujuća („guest“) mreža često ne dozvoljava vezu među uređajima.
- Drugi port: `PORT=8080 node server.js`.
- Proba sa dva igrača u istom pregledniku: otvori sobu i u drugoj kartici dodaj `&igrac=2` na adresu.

## Online, na Renderu (besplatno)

1. Na [dashboard.render.com](https://dashboard.render.com) izaberi **New > Blueprint** i poveži ovaj repozitorij.
2. Izaberi granu `globalna-verzija`. Postavke su u `render.yaml`.
3. Poslije objave podijeli adresu `https://….onrender.com`.

Besplatni server zaspi poslije 15 minuta bez posjeta, pa prvo otvaranje zna potrajati oko minute. Dok neko igra, server se sam drži budnim. Sobe žive samo u memoriji: novo objavljivanje ili restart briše partije u toku.

## Namaz

- Deset minuta prije vakta igra prikaže najavu, a uz dozvolu i obavijest preglednika.
- Prvih 20 minuta vakta igra je zatvorena. Partija se pauzira i nastavlja kad se igrači vrate.
- Važi za podne (petkom džumu), ikindiju, akšam i jaciju, po gradu koji izabere domaćin sobe.
- Za sabah stiže podsjetnik 45 minuta prije izlaska sunca. Igra se tada ne zatvara.

Obavijesti preglednika rade samo preko HTTPS-a (Render) ili na `localhost`. Na telefonima preko lokalnog wifija vidi se najava unutar igre. Obavijest stiže dok je stranica otvorena.

Vremena su iz podataka [vaktija.ba](https://vaktija.ba) ([repozitorij](https://github.com/vaktija/vaktija.ba)), prepakovana u `data/vaktija.json`, pa rade bez interneta za 118 gradova.

## Ekran

Ekran se ne gasi dok je igra otvorena i vidljiva. Preglednici to dozvoljavaju samo preko HTTPS-a (Render) ili na `localhost`, pa na telefonima preko lokalnog wifija važi uobičajeno gašenje ekrana.

## Izmjene

- `questions/`: teme i pitanja. Kratke funkcije za svaku vrstu pitanja su u `questions/pomoc.js`, a bodovanje u `questions/tipovi.js`.
- `empires.js`: imperije, boje i moći
- `game.js`: pravila, modovi, trajanje faza, cijene i događaji
- `map.js`: teritorije, kontinenti i morske rute
- `vaktija.js`: trajanje zaključavanja (`LOCK`) i najave (`REMIND`) i podsjetnika za sabah (`SUNRISE`)
- `public/film.js`, `public/karta.js`, `public/zvuk.js`: filmske scene, karta i zvučni efekti

`npm test` provjeri vaktiju, sva pitanja, server sa dva igrača i odigra 1000 partija (oko jedne minute). Poslije izmjene ponovo pokreni server.

Font Jost je pod SIL OFL licencom, a `vendor/qrcode` pod MIT.
