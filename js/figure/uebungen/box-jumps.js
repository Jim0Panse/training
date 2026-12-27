import { uebung } from '../uebung.js';
import { boxsprung } from '../sprung.js';

export default uebung(boxsprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden'], geraet: 'Kasten',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Schieb die Hüfte zurück und schwing die Arme nach hinten.'],
    hoch: ['Abspringen', 'Ausatmen', 'Streck Hüfte, Knie und Füße schnell und schwing die Arme hoch.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich mit beiden Füßen ganz auf der Box und richte dich auf.'],
    zurueck: ['Heruntersteigen', 'Einatmen', 'Steig einzeln herunter, spring nicht.'],
  },
  ausfuehrung: [
    'Stell dich etwa einen halben Schritt vor die Box.',
    'Hol mit Hüfte und Armen Schwung.',
    'Spring explosiv hoch und zieh die Füße unter dich.',
    'Lande weich, richte dich ganz auf und steig wieder herunter.',
  ],
  achten: [
    'Lande leise, die Knie bleiben über den Füßen.',
    'Beide Füße stehen ganz auf der Box.',
    'Nimm eine Höhe, auf der du nicht tief in der Hocke landest.',
    'Mach Pausen, bevor die Sprünge langsamer werden.',
  ],
});
