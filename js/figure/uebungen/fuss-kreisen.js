import { uebung } from '../uebung.js';
import { fussKreisen } from '../beindehnung.js';

export default uebung(fussKreisen(), {
  haupt: ['waden'], gelenk: ['sprunggelenk'], geraet: 'Wand zum Festhalten',
  phasen: {
    hoch: ['Kreisen', 'Weiteratmen', 'Zeichne mit den Zehen einen großen Kreis.'],
    ab: ['Kreisen', 'Weiteratmen', 'Führ den Fuß langsam weiter, das Bein bleibt ruhig.'],
  },
  ausfuehrung: [
    'Stell dich auf ein Bein und halt dich an der Wand fest.',
    'Heb den anderen Fuß etwas an.',
    'Zeichne mit den Zehen große, langsame Kreise.',
    'Wechsle nach der Hälfte die Richtung, dann den Fuß.',
  ],
  achten: [
    'Nur das Sprunggelenk bewegt sich, Knie und Hüfte bleiben ruhig.',
    'Mach die Kreise so groß wie möglich.',
    'Leichtes Knacken ohne Schmerz ist harmlos.',
    'Im Sitzen geht es genauso gut.',
  ],
});
