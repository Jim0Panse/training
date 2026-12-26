import { uebung } from '../uebung.js';
import { kniebeuge } from '../kniebeuge.js';

export default uebung(kniebeuge('multi'), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren'], geraet: 'Multipresse',
  phasen: {
    hoch: ['Aufstehen', 'Ausatmen', 'Quadrizeps und Gesäß drücken die Stange an den Schienen nach oben.'],
    ab: ['Beugen##Kniebeuge', 'Einatmen', 'Geh gerade nach unten, bis die Oberschenkel etwa waagerecht sind.'],
  },
  ausfuehrung: [
    'Stell die Sicherungen knapp unter die tiefste Stelle.',
    'Leg die Stange auf den oberen Rücken, die Füße stehen eine halbe Fußlänge davor.',
    'Dreh die Stange aus den Haken.',
    'Atme ein und geh langsam nach unten.',
    'Atme aus und drück dich über den ganzen Fuß wieder hoch.',
  ],
  achten: [
    'Der Rücken bleibt gerade und das Becken rollt unten nicht ein.',
    'Die Knie zeigen in Richtung der Zehen.',
    'Die Fersen bleiben am Boden.',
    'Dreh die Stange am Ende wieder sicher in die Haken.',
  ],
});
