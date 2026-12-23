import { uebung } from '../uebung.js';
import { hueftkreisStand } from '../boden.js';

export default uebung(hueftkreisStand(), {
  haupt: ['gesaess'], neben: ['adduktoren', 'unterer_ruecken'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Zur einen Seite', 'Einatmen', 'Schieb die Hüfte zur Seite und weiter nach hinten.'],
    ab: ['Zur anderen Seite', 'Ausatmen', 'Führ den Kreis über die andere Seite wieder nach vorn.'],
  },
  ausfuehrung: [
    'Stell dich etwas breiter als hüftbreit hin, die Hände sind an der Hüfte.',
    'Schieb die Hüfte nach vorn und dann zur Seite.',
    'Führ sie nach hinten und über die andere Seite wieder nach vorn.',
    'Wechsel nach der Hälfte die Richtung.',
  ],
  achten: [
    'Kopf und Füße bleiben möglichst an ihrem Platz.',
    'Fang mit kleinen Kreisen an und mach sie langsam größer.',
    'Die Knie bleiben weich.',
    'Kreis ruhig weiter und halt nicht die Luft an.',
  ],
});
