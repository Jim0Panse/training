import { uebung } from '../uebung.js';
import { sprunggelenkBand } from '../banddehnung.js';

export default uebung(sprunggelenkBand(), {
  haupt: ['waden'], gelenk: ['sprunggelenk'], geraet: 'Schlaufenband, tief hinter dir befestigt',
  phasen: {
    hoch: ['Vorschieben', 'Ausatmen', 'Schieb das Knie über die Zehen nach vorn, die Ferse bleibt am Boden.'],
    ab: ['Zurück', 'Einatmen', 'Geh langsam wieder zurück.'],
  },
  ausfuehrung: [
    'Befestige das Band knapp über dem Boden und leg es vorn um das Sprunggelenk, unter die Knöchel.',
    'Geh nach vorn, bis das Band kräftig nach hinten zieht, und knie dich auf das andere Bein.',
    'Atme aus und schieb das Knie über die Zehen nach vorn.',
    'Halt vorn zwei Sekunden und geh wieder zurück.',
    'Mach 10 bis 15 Wiederholungen und wechsle die Seite.',
  ],
  achten: [
    'Die Ferse bleibt immer am Boden.',
    'Das Knie zeigt in Richtung der mittleren Zehen.',
    'Mach das kurz vor dem Training: Die Beweglichkeit hält etwa 20 Minuten.',
    'Es darf ziehen, aber vorn im Gelenk nicht stechen.',
  ],
});
