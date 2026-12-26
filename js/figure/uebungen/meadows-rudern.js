import { uebung } from '../uebung.js';
import { meadows } from '../rudern.js';

export default uebung(meadows(), {
  haupt: ['latissimus'], neben: ['trapez', 'schulter_hinten', 'bizeps'], geraet: 'Langhantel in der Landmine',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh das Ende der Stange nach oben, der Ellbogen geht hinter den Körper.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam ab, bis der Arm lang ist und du die Dehnung spürst.'],
  },
  ausfuehrung: [
    'Steck ein Ende der Langhantel in die Landmine und belade das andere.',
    'Stell dich im Ausfallschritt seitlich neben das beladene Ende.',
    'Beug dich vor und greif das Ende der Stange von oben, der andere Unterarm liegt auf dem vorderen Knie.',
    'Atme aus und zieh den Ellbogen nach oben und hinten.',
    'Atme ein und lass die Stange langsam ab.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Rücken bleibt gerade, die Hüfte dreht sich nicht auf.',
    'Kleine Scheiben geben dir unten mehr Weg.',
    'Zieh ohne Schwung aus den Beinen.',
    'Stütz dich gut auf dem vorderen Knie ab.',
  ],
});
