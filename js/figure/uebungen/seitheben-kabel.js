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
    'Das Seil läuft vor dem Körper vorbei, die andere Hand liegt an der Hüfte.',
    'Atme aus und heb den Arm zur Seite bis auf Schulterhöhe.',
    'Atme ein und lass ihn langsam ab. Danach wechselst du die Seite.',
  ],
  achten: [
    'Der Ellbogen bleibt leicht gebeugt.',
    'Der Oberkörper bleibt gerade und lehnt sich nicht weg.',
    'Lass das Gewicht unten nicht aufsetzen.',
    'Das Kabel zieht auch unten: Nimm weniger Gewicht als mit der Hantel.',
  ],
});
