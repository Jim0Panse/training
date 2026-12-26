import { uebung } from '../uebung.js';
import { seithebenKabel } from '../schulter.js';

export default uebung(seithebenKabel(), {
  haupt: ['schulter_seite'], neben: ['trapez'], geraet: 'Kabelzug mit Einhandgriff, Rolle unten',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Zieh den Arm vor dem Körper vorbei zur Seite, bis er auf Schulterhöhe ist.'],
    ab: ['Ablassen', 'Einatmen', 'Lass den Arm langsam wieder vor den Körper zurück.'],
  },
  ausfuehrung: [
    'Stell die Rolle ganz nach unten und häng den Einhandgriff ein.',
    'Stell dich seitlich zum Turm und greif mit der äußeren Hand.',
    'Das Seil läuft vor dem Körper vorbei, der andere Arm hängt locker.',
    'Atme aus und heb den Arm zur Seite bis auf Schulterhöhe.',
    'Atme ein und lass ihn langsam ab.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Ellbogen bleibt leicht gebeugt.',
    'Der Oberkörper bleibt gerade und lehnt sich nicht weg.',
    'Lass das Gewicht unten nicht aufsetzen.',
    'Das Kabel zieht auch unten: Nimm weniger Gewicht als mit der Hantel.',
  ],
});
