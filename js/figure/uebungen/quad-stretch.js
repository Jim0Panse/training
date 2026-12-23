import { uebung } from '../uebung.js';
import { quadStand } from '../beindehnung.js';

export default uebung(quadStand(), {
  haupt: ['quadrizeps'], geraet: 'Wand zum Festhalten',
  phasen: {
    hoch: ['Ferse zum Gesäß', 'Ausatmen', 'Zieh den Fuß heran und schieb die Hüfte leicht vor.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Halt die Dehnung vorn am Oberschenkel.'],
    ab: ['Lösen', 'Einatmen', 'Gib langsam nach und stell den Fuß ab.'],
  },
  ausfuehrung: [
    'Stell dich auf ein Bein und halt dich an der Wand fest.',
    'Greif den Fuß des anderen Beins hinter dir.',
    'Zieh die Ferse zum Gesäß und schieb die Hüfte leicht vor.',
    'Halt die Dehnung und wechsle dann das Bein.',
  ],
  achten: [
    'Die Knie bleiben nah beieinander.',
    'Spann das Gesäß an, damit du nicht ins Hohlkreuz fällst.',
    'Zieh am Fußrücken oder Knöchel, nicht an den Zehen.',
    'Bei Druck im Knie zieh weniger stark.',
  ],
});
