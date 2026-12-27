import { uebung } from '../uebung.js';
import { pistol } from '../kniebeuge.js';

export default uebung(pistol(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Aufstehen', 'Ausatmen', 'Ein Bein drückt dich allein wieder nach oben.'],
    ab: ['Beugen##Kniebeuge', 'Einatmen', 'Geh auf einem Bein tief in die Hocke, das andere bleibt fast gestreckt vor dir.'],
  },
  ausfuehrung: [
    'Stell dich auf ein Bein und heb das andere fast gestreckt nach vorn.',
    'Streck die Arme als Gegengewicht nach vorn.',
    'Atme ein und geh langsam nach unten, die Ferse bleibt am Boden.',
    'Atme aus und drück dich wieder hoch.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Knie zeigt in Richtung der Zehen.',
    'Die Ferse des Standbeins bleibt am Boden.',
    'Halt dich am Anfang fest oder setz dich auf eine Bank.',
    'Geh nur so tief, wie du die Bewegung bremsen kannst.',
  ],
});
