import { uebung } from '../uebung.js';
import { presseEinbeinig } from '../beinmaschine.js';

export default uebung(presseEinbeinig(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren'], geraet: 'Beinpresse 45°, mit einem Bein',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Quadrizeps und Gesäß eines Beins drücken die Platte weg.'],
    ab: ['Ablassen', 'Einatmen', 'Beug das Bein langsam, bis das Knie etwa im rechten Winkel steht.'],
  },
  ausfuehrung: [
    'Setz dich so hin, dass Rücken und Gesäß fest am Polster liegen.',
    'Stell einen Fuß mitten auf die Platte, der andere steht am Boden.',
    'Drück die Platte weg und löse die Sicherung.',
    'Atme ein und senk das Gewicht langsam ab.',
    'Atme aus und drück die Platte mit dem ganzen Fuß wieder hoch.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Nimm deutlich weniger als die Hälfte des Gewichts für beide Beine.',
    'Das Becken bleibt gerade und hebt nicht ab.',
    'Das Knie zeigt in Richtung der Zehen.',
    'Streck das Knie oben nicht ganz durch.',
  ],
});
