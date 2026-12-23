import { uebung } from '../uebung.js';
import { fahrrad } from '../rumpf.js';

export default uebung(fahrrad(), {
  haupt: ['seitl_bauch'], neben: ['bauch_oben', 'bauch_unten'], geraet: 'Matte',
  phasen: {
    hoch: ['Eindrehen', 'Ausatmen', 'Dreh den Brustkorb zum Knie, das zu dir kommt. Das andere Bein streckt sich.'],
    ab: ['Wechseln', 'Einatmen', 'Komm zur Mitte und wechsel die Beine.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und leg die Hände an die Schläfen.',
    'Heb die Schultern und die Beine vom Boden.',
    'Atme aus, zieh ein Knie heran und dreh die Schulter der anderen Seite dorthin.',
    'Atme ein und wechsel ruhig die Seite.',
  ],
  achten: [
    'Dreh aus dem Rumpf, nicht nur mit dem Ellbogen.',
    'Zieh nicht am Kopf.',
    'Der untere Rücken bleibt am Boden.',
    'Langsam ist hier schwerer und besser.',
  ],
});
