import { uebung } from '../uebung.js';
import { boxsprung } from '../sprung.js';

export default uebung(boxsprung({ sitz: true }), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden'], geraet: 'Kasten und Bank',
  phasen: {
    ab: ['Schwung holen', 'Einatmen', 'Neig dich im Sitzen vor und nimm die Arme zurück.'],
    hoch: ['Abspringen', 'Ausatmen', 'Drück die Füße in den Boden und spring direkt aus dem Sitzen.'],
    landen: ['Landen', 'Weiteratmen', 'Lande weich mit beiden Füßen ganz auf der Box und richte dich auf.'],
    zurueck: ['Zurück zur Bank', 'Einatmen', 'Steig einzeln herunter und setz dich wieder hin.'],
  },
  ausfuehrung: [
    'Setz dich auf eine Bank, die Füße stehen fest auf dem Boden.',
    'Neig dich vor und nimm die Arme zurück.',
    'Spring ohne zweites Ausholen explosiv auf die Box.',
    'Richte dich auf, steig herunter und setz dich wieder.',
  ],
  achten: [
    'Sitz vor jedem Sprung kurz still.',
    'Die Knie fallen beim Absprung nicht nach innen.',
    'Lande leise und mit dem ganzen Fuß.',
    'Wähl die Box niedriger als beim normalen Box Jump.',
  ],
});
