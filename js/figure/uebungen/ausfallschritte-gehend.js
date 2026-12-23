import { uebung } from '../uebung.js';
import { gehend } from '../ausfall.js';

export default uebung(gehend(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'beinbeuger'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Hochdrücken', 'Ausatmen', 'Drück dich über das vordere Bein hoch und zieh das hintere nach vorn.'],
    ab: ['Schritt nach vorn', 'Einatmen', 'Setz den Fuß weit vorn auf und senk das hintere Knie bis knapp über den Boden.'],
  },
  ausfuehrung: [
    'Stell dich aufrecht hin, die Kurzhanteln hängen neben dem Körper.',
    'Mach einen großen Schritt nach vorn und atme dabei ein.',
    'Senk dich ab, bis beide Knie etwa im rechten Winkel sind.',
    'Atme aus, drück dich hoch und geh direkt in den nächsten Schritt.',
    'Wechsle mit jedem Schritt das Bein.',
  ],
  achten: [
    'Das vordere Knie zeigt in Richtung der Zehen.',
    'Der Oberkörper bleibt aufrecht.',
    'Die Füße stehen hüftbreit, nicht hintereinander auf einer Linie.',
    'Setz das hintere Knie nicht hart auf.',
  ],
});
