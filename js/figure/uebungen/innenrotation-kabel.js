import { uebung } from '../uebung.js';
import { rotation } from '../schulter.js';

export default uebung(rotation(false), {
  haupt: ['schulter_vorne'], neben: ['brust'], geraet: 'Kabelzug mit Einhandgriff, Rolle auf Ellbogenhöhe',
  phasen: {
    hoch: ['Nach innen drehen', 'Ausatmen', 'Dreh den Unterarm vor den Bauch. Brust und vordere Schulter helfen den tiefen Schultermuskeln.'],
    ab: ['Zurückdrehen', 'Einatmen', 'Lass den Unterarm langsam nach außen zurück.'],
  },
  ausfuehrung: [
    'Stell die Rolle auf Ellbogenhöhe und häng den Einhandgriff ein.',
    'Stell dich seitlich zum Turm und greif mit der inneren Hand.',
    'Beug den Ellbogen rechtwinklig und leg ihn an die Seite.',
    'Atme aus und dreh den Unterarm vor den Bauch.',
    'Atme ein und dreh ihn langsam zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Ellbogen bleibt an der Seite.',
    'Der Oberkörper dreht sich nicht mit.',
    'Geh nur so weit nach außen, wie es ohne Ziehen geht.',
    'Nimm wenig Gewicht und beweg dich langsam.',
  ],
});
