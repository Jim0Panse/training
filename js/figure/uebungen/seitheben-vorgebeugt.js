import { uebung } from '../uebung.js';
import { vorgebeugtSeit } from '../schulter.js';

export default uebung(vorgebeugtSeit(), {
  haupt: ['schulter_hinten'], neben: ['trapez'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Die hintere Schulter hebt die Arme zur Seite, bis sie auf Höhe des Rückens sind.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Arme langsam wieder nach unten hängen.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin und beug die Knie leicht.',
    'Schieb die Hüfte nach hinten, bis der Oberkörper fast waagerecht ist.',
    'Lass die Hanteln unter den Schultern hängen, die Handflächen zeigen zueinander.',
    'Atme aus und heb die Arme mit leicht gebeugten Ellbogen zur Seite.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Der Rücken bleibt gerade und ruhig.',
    'Zieh nach außen, nicht nach hinten, sonst übernimmt der Rücken.',
    'Hol keinen Schwung.',
    'Der Blick geht zum Boden, der Nacken bleibt lang.',
  ],
});
