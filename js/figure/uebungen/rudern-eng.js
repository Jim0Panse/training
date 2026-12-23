import { uebung } from '../uebung.js';
import { kabelrudern } from '../rudersitz.js';

export default uebung(kabelrudern('eng'), {
  haupt: ['latissimus'], neben: ['trapez', 'schulter_hinten', 'bizeps'], geraet: 'Ruderzug am Kabel mit engem Griff',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Richte dich auf und zieh den Griff zum Bauch. Die Ellbogen gehen eng am Körper nach hinten.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass den Griff langsam nach vorn, bis die Arme gestreckt sind und der Rücken gedehnt ist.'],
  },
  ausfuehrung: [
    'Setz dich hin, stell die Füße gegen die Platten und beug die Knie leicht.',
    'Greif den engen Griff und setz dich aufrecht hin.',
    'Atme aus und zieh den Griff zum Bauch.',
    'Halt kurz und zieh die Schulterblätter zusammen.',
    'Atme ein und lass den Griff langsam nach vorn.',
  ],
  achten: [
    'Der Rücken bleibt gerade, auch vorn in der Dehnung.',
    'Lehn dich hinten nur wenig zurück.',
    'Die Schultern bleiben tief, weg von den Ohren.',
    'Denk an die Ellbogen, nicht an die Hände.',
  ],
});
