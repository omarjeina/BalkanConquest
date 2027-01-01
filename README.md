# Balkanska osvajanja

Kviz osvajanja za 2 do 6 igrača na istom wifiju. Partija traje najviše 10, 15 ili 20 minuta.

## Pokretanje

    node server.js

Treba samo Node.js (16+), bez instalacije paketa i bez interneta. Adresa i QR kod su na početnoj stranici.
Ako telefoni ne mogu otvoriti stranicu, propusti port 7777 kroz firewall (`sudo ufw allow 7777/tcp`) i provjeri da ruter nema uključenu izolaciju klijenata („guest“ mreža).

## Izmjene

- `questions/`: teme, kategorije i pitanja (upute su u `questions/index.js`)
- `empires.js`: carstva, boje i opisi moći
- `game.js`: pravila, modovi (`MODES`), trajanje faza (`T`), cijene (`COST`), događaji
- `map.js`: pokrajine i obala
- `npm test`: odigra preko 1000 partija u svim modovima i temama i provjeri trajanje, pravila i ravnotežu carstava

Poslije izmjene ponovo pokreni server. Font Jost je pod SIL OFL licencom, a `vendor/qrcode` pod MIT.
