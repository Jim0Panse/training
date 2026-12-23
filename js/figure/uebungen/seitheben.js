import { uebung } from '../uebung.js';
import { seitheben } from '../schulter.js';

export default uebung(seitheben(), {
  haupt: ['schulter_seite'], neben: ['trapez'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Die seitliche Schulter hebt die Arme zur Seite, bis sie auf Schulterhöhe sind.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Arme langsam wieder nach unten.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Kurzhanteln hängen neben den Oberschenkeln.',
    'Beug die Ellbogen leicht und halt diesen Winkel.',
    'Atme aus und heb die Arme zur Seite bis auf Schulterhöhe.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Führ mit den Ellbogen, die Hände kommen nur mit.',
    'Heb nicht höher als bis zur Schulter.',
    'Hol keinen Schwung aus dem Oberkörper.',
    'Zieh die Schultern nicht zu den Ohren.',
  ],
});
