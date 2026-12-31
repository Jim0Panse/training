import { uebung } from '../uebung.js';
import { stuetzBand } from '../bandkraft.js';

export default uebung(stuetzBand(), {
  haupt: ['brust'], neben: ['trizeps', 'schulter_vorne'], geraet: 'Widerstandsband über dem oberen Rücken',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk den ganzen Körper gerade ab, bis die Brust kurz über dem Boden ist.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Drück dich gegen das Band hoch. Oben spannt es am stärksten.'],
  },
  ausfuehrung: [
    'Leg das Band quer über die Schulterblätter und nimm in jede Hand ein Ende.',
    'Stütz dich auf die Hände, die Enden klemmen unter den Handflächen.',
    'Mach dich von Kopf bis Fuß gerade.',
    'Atme ein und senk dich ab, bis die Brust kurz über dem Boden ist.',
    'Atme aus und drück dich gegen das Band hoch, bis die Arme gestreckt sind.',
  ],
  achten: [
    'Halt die Ellbogen schräg nach hinten, nicht weit zur Seite.',
    'Schaffst du mehr als 15 Wiederholungen, nimm ein stärkeres Band.',
    'Achte darauf, dass das Band nicht zum Nacken rutscht.',
    'Prüf das Band vorher auf Risse.',
  ],
});
