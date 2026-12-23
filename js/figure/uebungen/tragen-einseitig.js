import { uebung } from '../uebung.js';
import { kettlebellTragen } from '../tragen.js';

export default uebung(kettlebellTragen(false), {
  haupt: ['seitl_bauch'], neben: ['unterarme', 'trapez'], geraet: 'Kettlebell',
  phasen: {
    hoch: ['Gehen', 'Weiteratmen', 'Geh aufrecht. Der Bauch hält dich gerade, obwohl das Gewicht zur Seite zieht.'],
    ab: ['Gehen', 'Weiteratmen', 'Kleine, ruhige Schritte, die Schultern bleiben waagerecht.'],
  },
  ausfuehrung: [
    'Stell die Kettlebell neben dich und heb sie mit geradem Rücken auf.',
    'Richte dich ganz auf und spann den Bauch an.',
    'Geh mit kleinen Schritten, der Körper bleibt gerade.',
    'Mach die gleiche Strecke mit der anderen Hand.',
  ],
  achten: [
    'Lehn dich weder zum Gewicht noch davon weg.',
    'Die Schultern bleiben auf gleicher Höhe.',
    'Die Kettlebell berührt das Bein nicht.',
    'Atme ruhig weiter.',
  ],
});
