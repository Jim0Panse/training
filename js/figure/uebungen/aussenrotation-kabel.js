import { uebung } from '../uebung.js';
import { rotation } from '../schulter.js';

export default uebung(rotation(true), {
  haupt: ['schulter_hinten'], geraet: 'Kabelzug mit Einhandgriff, Rolle auf Ellbogenhöhe',
  phasen: {
    hoch: ['Nach außen drehen', 'Ausatmen', 'Dreh den Unterarm nach außen. Die Muskeln hinten an der Schulter arbeiten.'],
    ab: ['Zurückdrehen', 'Einatmen', 'Lass den Unterarm langsam vor den Bauch zurück.'],
  },
  ausfuehrung: [
    'Stell die Rolle auf Ellbogenhöhe und häng den Einhandgriff ein.',
    'Stell dich seitlich zum Turm und greif mit der äußeren Hand.',
    'Beug den Ellbogen rechtwinklig und leg ihn an die Seite.',
    'Atme aus und dreh den Unterarm nach außen.',
    'Atme ein und dreh ihn langsam zurück.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Ellbogen bleibt an der Seite, ein kleines Handtuch dazwischen hilft.',
    'Der Oberkörper dreht sich nicht mit.',
    'Nimm sehr wenig Gewicht und beweg dich langsam.',
    'Halt das Handgelenk gerade.',
  ],
});
