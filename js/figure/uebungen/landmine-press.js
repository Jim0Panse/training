import { uebung } from '../uebung.js';
import { landmine } from '../schulter.js';

export default uebung(landmine(), {
  haupt: ['schulter_vorne'], neben: ['brust', 'trizeps'], geraet: 'Langhantel in der Landmine',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Drück das Ende der Stange schräg nach vorn oben, bis der Arm gestreckt ist.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam bis vor die Schulter zurück.'],
  },
  ausfuehrung: [
    'Steck ein Ende der Langhantel in die Landmine und belade das andere.',
    'Stell dich im leichten Ausfallschritt hin und halt das Ende mit einer Hand vor der Schulter.',
    'Spann Bauch und Gesäß an.',
    'Atme aus und drück die Stange nach vorn oben.',
    'Atme ein und lass sie langsam zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Oberkörper dreht sich nicht mit.',
    'Der Ellbogen bleibt unten nah am Körper.',
    'Lehn dich oben leicht in die Bewegung hinein.',
    'Der schräge Weg schont die Schultern, wenn Drücken über Kopf zwickt.',
  ],
});
