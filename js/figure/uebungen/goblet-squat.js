import { uebung } from '../uebung.js';
import { kniebeuge } from '../kniebeuge.js';

export default uebung(kniebeuge('goblet'), {
  haupt: ['quadrizeps'], neben: ['gesaess', 'adduktoren'], geraet: 'Kettlebell',
  phasen: {
    hoch: ['Aufstehen', 'Ausatmen', 'Der Quadrizeps streckt die Knie und drückt dich nach oben.'],
    ab: ['Beugen##Kniebeuge', 'Einatmen', 'Setz dich zwischen die Fersen, der Oberkörper bleibt aufrecht.'],
  },
  ausfuehrung: [
    'Halt die Kettlebell an den Seiten des Griffs dicht vor der Brust.',
    'Stell dich etwas weiter als hüftbreit hin, die Zehen zeigen leicht nach außen.',
    'Atme ein und setz dich tief nach unten, die Ellbogen gehen zwischen die Knie.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Die Kettlebell bleibt dicht am Körper.',
    'Der Rücken bleibt gerade, der Blick geht nach vorn.',
    'Die Knie zeigen in Richtung der Zehen.',
    'Die Fersen bleiben am Boden.',
  ],
});
