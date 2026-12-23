import { uebung } from '../uebung.js';
import { umgekehrt } from '../rudern.js';

export default uebung(umgekehrt(), {
  haupt: ['latissimus', 'trapez'], neben: ['schulter_hinten', 'bizeps'], geraet: 'Stange in der Multipresse, eigenes Gewicht',
  phasen: {
    hoch: ['Hochziehen', 'Ausatmen', 'Zieh die Brust zur Stange. Latissimus und oberer Rücken heben deinen Körper.'],
    ab: ['Ablassen', 'Einatmen', 'Lass dich langsam ab, bis die Arme gestreckt sind. Der Körper bleibt gerade.'],
  },
  ausfuehrung: [
    'Stell die Stange etwa auf Hüfthöhe und sichere sie.',
    'Leg dich darunter und greif sie etwas weiter als schulterbreit von oben.',
    'Streck die Beine, nur die Fersen berühren den Boden.',
    'Atme aus und zieh die Brust zur Stange.',
    'Atme ein und lass dich langsam wieder ab.',
  ],
  achten: [
    'Der Körper bleibt von den Schultern bis zu den Fersen eine Linie.',
    'Spann Bauch und Gesäß an, damit die Hüfte nicht durchhängt.',
    'Leichter wird es mit einer höheren Stange oder gebeugten Knien.',
    'Zieh die Brust zur Stange, nicht das Kinn.',
  ],
});
