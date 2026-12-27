import { uebung } from '../uebung.js';
import { huerdeSeit } from '../sprung.js';

export default uebung(huerdeSeit(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'adduktoren'], geraet: 'Hürde',
  phasen: {
    ab: ['Abfedern', 'Einatmen', 'Lande weich neben der Hürde und hol Schwung.'],
    hoch: ['Über die Hürde', 'Ausatmen', 'Spring seitlich hoch und zieh die Knie über die Hürde.'],
  },
  ausfuehrung: [
    'Stell dich seitlich neben eine niedrige Hürde.',
    'Spring mit beiden Beinen explosiv seitlich darüber.',
    'Lande weich mit beiden Füßen.',
    'Spring direkt wieder zurück.',
  ],
  achten: [
    'Die Hüfte zeigt die ganze Zeit nach vorn.',
    'Die Knie bleiben über den Füßen.',
    'Lande mit genug Abstand zur Hürde.',
    'Fang mit einer sehr niedrigen Hürde an.',
  ],
});
