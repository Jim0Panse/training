import { uebung } from '../uebung.js';
import { situp } from '../rumpf.js';

export default uebung(situp(), {
  haupt: ['bauch_oben'], neben: ['bauch_unten'], geraet: 'Matte',
  phasen: {
    hoch: ['Aufrichten', 'Ausatmen', 'Roll dich Wirbel für Wirbel auf, bis der Oberkörper bei den Knien ist.'],
    ab: ['Abrollen', 'Einatmen', 'Roll dich langsam wieder ab, zuerst der untere Rücken.'],
  },
  ausfuehrung: [
    'Leg dich auf den Rücken und stell die Füße auf.',
    'Leg die Hände locker an die Schläfen.',
    'Atme aus und roll dich bis zum Sitzen auf.',
    'Atme ein und roll dich langsam wieder ab.',
  ],
  achten: [
    'Zieh nicht am Kopf.',
    'Die Füße bleiben am Boden.',
    'Hol keinen Schwung mit den Armen.',
    'Zwickt der untere Rücken, nimm lieber Crunches.',
  ],
});
