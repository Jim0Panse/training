import { uebung } from '../uebung.js';
import { fronthebenKH } from '../schulter.js';

export default uebung(fronthebenKH(), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Die vordere Schulter hebt die Arme nach vorn, bis sie auf Schulterhöhe sind.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Arme langsam wieder zu den Oberschenkeln.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Hanteln hängen vor den Oberschenkeln.',
    'Die Handflächen zeigen zu den Beinen, die Ellbogen sind leicht gebeugt.',
    'Atme aus und heb die Arme nach vorn bis auf Schulterhöhe.',
    'Atme ein und lass sie langsam wieder ab.',
  ],
  achten: [
    'Hol keinen Schwung aus der Hüfte.',
    'Geh nicht ins Hohlkreuz, spann den Bauch an.',
    'Heb nicht höher als bis zur Schulter.',
    'Du kannst die Arme auch abwechselnd heben.',
  ],
});
