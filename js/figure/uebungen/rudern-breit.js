import { uebung } from '../uebung.js';
import { kabelrudern } from '../rudersitz.js';

export default uebung(kabelrudern('weit'), {
  haupt: ['trapez', 'latissimus'], neben: ['schulter_hinten', 'bizeps'], geraet: 'Ruderzug am Kabel mit breiter Stange',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Stange zur unteren Brust. Die Ellbogen gehen nach außen, der obere Rücken arbeitet stark mit.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Stange langsam nach vorn, bis die Arme gestreckt sind.'],
  },
  ausfuehrung: [
    'Häng die breite Stange ein und setz dich mit leicht gebeugten Knien hin.',
    'Greif die Stange weit von oben und setz dich aufrecht hin.',
    'Atme aus und zieh sie zur unteren Brust, die Ellbogen zeigen nach außen.',
    'Halt kurz und zieh die Schulterblätter zusammen.',
    'Atme ein und lass die Stange langsam nach vorn.',
  ],
  achten: [
    'Der Rücken bleibt gerade und bewegt sich nur wenig.',
    'Zieh die Schultern nicht hoch.',
    'Nimm weniger Gewicht als mit dem engen Griff.',
    'Lass das Gewicht vorn nicht auf den Block fallen.',
  ],
});
