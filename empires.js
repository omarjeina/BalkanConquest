'use strict';
// Izmišljene imperije. `mod` su brojevi koje čita game.js, `motif` je uzorak u public/mapa.js.
module.exports = [
  { id: 'aurora', name: 'Savez Aurora', motto: 'Svjetlost sjevera', capital: 'atlantik', color: '#4FB3E8', motif: 'romb', power: 'Nebeska flota', text: 'Avion košta 1 kredit manje.', mod: { cheap: { avion: 1 } } },
  { id: 'solara', name: 'Republika Solara', motto: 'Sunce nikad ne zalazi', capital: 'brazil', color: '#F6BE2C', motif: 'sunce', power: 'Solarne farme', text: 'Svake četvrte runde dobijaš 2 kredita više.', mod: { solar: 2 } },
  { id: 'valdor', name: 'Kraljevina Valdor', motto: 'Zid koji pamti', capital: 'zapad', color: '#A77BEB', motif: 'stepenice', power: 'Majstori tvrđava', text: 'Bunker i PZO te koštaju samo 1 kredit.', mod: { build: 1 } },
  { id: 'zahrun', name: 'Emirat Zahrun', motto: 'Brži od pješčane oluje', capital: 'arabija', color: '#F0803C', motif: 'dine', power: 'Pustinjske kolone', text: 'Tenkovi dobijaju +12 snage, a napad sa više strana te ne slabi.', mod: { unit: { tenk: 12 }, nosiege: true } },
  { id: 'kilima', name: 'Unija Kilima', motto: 'Padni, ustani, pobijedi', capital: 'savana', color: '#46B96A', motif: 'zub', power: 'Kontranapad', text: 'Kad odbiješ napad: 2 kredita i +12 snage iduće runde.', mod: { spite: 12 } },
  { id: 'jadeon', name: 'Dominion Jadeon', motto: 'Strpljenje i preciznost', capital: 'kina', color: '#2CC2B0', motif: 'val', power: 'Roj dronova', text: 'Dron košta 1 kredit manje i dobija +5 snage.', mod: { cheap: { dron: 1 }, unit: { dron: 5 } } },
  { id: 'boreja', name: 'Carstvo Boreja', motto: 'Zima je naš saveznik', capital: 'sibir', color: '#E4ECF2', motif: 'pahulja', power: 'Ledeni štit', text: '+24 snage kad god se braniš.', mod: { defend: 24 } },
  { id: 'koral', name: 'Koralna federacija', motto: 'Svaka obala je blizu', capital: 'iaustralija', color: '#F26D8B', motif: 'krug', power: 'Desant', text: 'Pješadija napada svaku obalu na svijetu i dobija +10 snage.', mod: { landing: true, unit: { pjesadija: 10 } } },
];
