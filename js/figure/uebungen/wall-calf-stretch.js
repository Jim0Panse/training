import { uebung } from '../uebung.js';
import { wadeWand } from '../beindehnung.js';

export default uebung(wadeWand(), {
  haupt: ['waden'], geraet: 'Wand',
  phasen: {
    hoch: ['Hüfte vorschieben', 'Ausatmen', 'Schieb die Hüfte zur Wand, die hintere Ferse bleibt unten.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Halt die Dehnung oben in der Wade.'],
    ab: ['Lösen', 'Einatmen', 'Nimm die Hüfte langsam wieder zurück.'],
  },
  ausfuehrung: [
    'Stell dich vor eine Wand und leg die Hände in Schulterhöhe an.',
    'Mach mit einem Bein einen Schritt nach hinten und streck es.',
    'Beug das vordere Knie und schieb die Hüfte zur Wand.',
    'Halt die Dehnung und wechsle dann das Bein.',
  ],
  achten: [
    'Die hintere Ferse bleibt fest am Boden.',
    'Der hintere Fuß zeigt gerade nach vorn.',
    'Das hintere Knie bleibt gestreckt.',
    'Kopf, Rücken und hinteres Bein bilden etwa eine Linie.',
  ],
});
