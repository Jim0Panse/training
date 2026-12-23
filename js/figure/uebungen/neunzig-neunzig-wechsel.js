import { uebung } from '../uebung.js';
import { neunzigWechsel } from '../boden.js';

export default uebung(neunzigWechsel(), {
  haupt: ['gesaess'], neben: ['adduktoren', 'seitl_bauch'], geraet: 'Matte',
  phasen: {
    hoch: ['Zur Seite', 'Ausatmen', 'Lass beide Knie zusammen zu einer Seite sinken.'],
    ab: ['Zur Mitte', 'Einatmen', 'Heb die Knie wieder an, dann ist die andere Seite dran.'],
  },
  ausfuehrung: [
    'Setz dich hin, die Füße stehen breiter als die Hüfte.',
    'Stütz dich mit den Händen hinter dir ab.',
    'Lass beide Knie langsam zu einer Seite sinken.',
    'Heb sie wieder an und wechsel die Seite.',
  ],
  achten: [
    'Die Füße bleiben an ihrem Platz und rollen nur mit.',
    'Die Brust bleibt aufrecht.',
    'Beweg dich langsam, ohne die Knie fallen zu lassen.',
    'Klappt es gut, nimm die Hände vom Boden.',
  ],
});
