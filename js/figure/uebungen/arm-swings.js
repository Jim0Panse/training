import { uebung } from '../uebung.js';
import { armschwung } from '../dehnung.js';

export default uebung(armschwung(), {
  haupt: ['brust', 'schulter_hinten'], neben: ['schulter_vorne', 'trapez'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Öffnen', 'Einatmen', 'Schwing die Arme weit zur Seite, die Brust geht auf.'],
    ab: ['Kreuzen', 'Ausatmen', 'Schwing die Arme vor der Brust übereinander.'],
  },
  ausfuehrung: [
    'Stell dich aufrecht hin und heb die Arme auf Schulterhöhe.',
    'Schwing beide Arme locker zur Seite nach hinten.',
    'Schwing sie nach vorn und kreuz sie vor der Brust.',
    'Wechsel jedes Mal, welcher Arm oben liegt.',
  ],
  achten: [
    'Fang klein an und werde nach und nach größer.',
    'Schwing locker und ohne zu reißen.',
    'Die Schultern bleiben unten.',
    'Der Rücken bleibt gerade, geh beim Öffnen nicht ins Hohlkreuz.',
  ],
});
