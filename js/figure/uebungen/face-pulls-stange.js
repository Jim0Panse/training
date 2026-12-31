import { uebung } from '../uebung.js';
import { facePullStange } from '../rudern.js';

export default uebung(facePullStange(), {
  haupt: ['schulter_hinten'], neben: ['trapez', 'bizeps'], geraet: 'Niedrige Stange, etwa auf Brusthöhe',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh dein Gesicht zur Stange, die Ellbogen gehen weit nach außen.'],
    ab: ['Ablassen', 'Einatmen', 'Lass dich langsam ab, bis die Arme gestreckt sind.'],
  },
  ausfuehrung: [
    'Greif die Stange von oben, etwas weiter als schulterbreit.',
    'Lauf mit den Füßen nach vorn, bis du schräg unter der Stange hängst, nur die Fersen am Boden.',
    'Spann Bauch und Gesäß an, der Körper bildet eine Linie.',
    'Atme aus und zieh dein Gesicht zur Stange.',
    'Atme ein und lass dich langsam wieder ab.',
  ],
  achten: [
    'Die Ellbogen bleiben auf Höhe der Schultern, sonst arbeitet vor allem der Latissimus.',
    'Zieh zum Gesicht, nicht zur Brust.',
    'Die Hüfte hängt nicht durch.',
    'Zu schwer? Stell die Füße weiter zurück, dann stehst du aufrechter.',
  ],
});
