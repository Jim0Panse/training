import { uebung } from '../uebung.js';
import { crunches } from '../bauch.js';

export default uebung(crunches(), {
  haupt: ['bauch_oben'], neben: ['bauch_unten'], geraet: 'Matte',
  phasen: {
    hoch: ['Einrollen', 'Ausatmen', 'Die Bauchmuskeln rollen den Brustkorb in Richtung Becken.'],
    ab: ['Abrollen', 'Einatmen', 'Roll den Rücken langsam wieder ab, Wirbel für Wirbel.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und stell die Füße auf.',
    'Leg die Hände locker an die Schläfen, die Ellbogen zeigen nach außen.',
    'Atme aus und roll die Schultern vom Boden.',
    'Atme ein und roll dich langsam wieder ab.',
  ],
  achten: [
    'Der untere Rücken bleibt am Boden.',
    'Zieh nicht am Kopf.',
    'Zwischen Kinn und Brust passt immer eine Faust.',
    'Arbeite langsam und ohne Schwung.',
  ],
});
