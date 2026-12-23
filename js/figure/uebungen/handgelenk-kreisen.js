import { uebung } from '../uebung.js';
import { handKreisen } from '../dehnung.js';

export default uebung(handKreisen(), {
  haupt: ['unterarme'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Kreisen', 'Einatmen', 'Lass beide Hände langsam im Kreis laufen.'],
    ab: ['Kreisen', 'Ausatmen', 'Die Unterarme bleiben dabei ruhig.'],
  },
  ausfuehrung: [
    'Beug die Ellbogen und halt die Unterarme vor dem Körper.',
    'Lass beide Hände langsam und groß kreisen.',
    'Mach 10 Kreise und wechsel dann die Richtung.',
    'Schüttel die Hände danach kurz aus.',
  ],
  achten: [
    'Beweg nur die Handgelenke.',
    'Kreis langsam und so groß wie möglich.',
    'Knackt es ohne Schmerz, ist das harmlos.',
    'Halt die Schultern locker.',
  ],
});
