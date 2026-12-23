import { uebung } from '../uebung.js';
import { knieWand } from '../beindehnung.js';

export default uebung(knieWand(), {
  haupt: ['waden'], geraet: 'Wand und Matte',
  phasen: {
    hoch: ['Knie zur Wand', 'Ausatmen', 'Schieb das Knie über die Zehen, bis es die Wand berührt.'],
    ab: ['Zurück', 'Einatmen', 'Geh langsam zurück, die Ferse bleibt am Boden.'],
  },
  ausfuehrung: [
    'Knie dich vor eine Wand und stell einen Fuß nach vorn.',
    'Lass zwischen Zehen und Wand etwa eine Handbreit Platz.',
    'Schieb das Knie nach vorn zur Wand und wieder zurück.',
    'Rück den Fuß weiter weg, wenn es leicht geht, dann wechsle das Bein.',
  ],
  achten: [
    'Die Ferse bleibt die ganze Zeit am Boden.',
    'Das Knie wandert über die mittleren Zehen und knickt nicht nach innen.',
    'Beweg dich langsam und ohne Druck.',
    'Bei einem Zwicken vorn im Gelenk geh nicht so weit.',
  ],
});
