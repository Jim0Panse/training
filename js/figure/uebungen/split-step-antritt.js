import { uebung } from '../uebung.js';
import { auftakt } from '../sprung.js';

export default uebung(auftakt(), {
  haupt: ['quadrizeps', 'waden'], neben: ['gesaess', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Auftaktsprung', 'Einatmen', 'Mach einen kleinen Sprung und öffne die Beine.'],
    landen: ['Landen', 'Weiteratmen', 'Lande breit auf dem Vorfuß, das Gewicht ist vorn.'],
    ab: ['Antritt', 'Ausatmen', 'Drück dich sofort ab und sprinte los.'],
  },
  ausfuehrung: [
    'Stell dich locker auf den Vorfuß, die Knie leicht gebeugt.',
    'Mach einen kleinen Sprung und lande etwas breiter.',
    'Drück dich sofort explosiv in eine Richtung ab und sprinte ein paar Schritte.',
    'Geh zurück und wechsle die Richtung.',
  ],
  achten: [
    'Der Sprung ist flach und schnell.',
    'Lande mit beiden Füßen fast gleichzeitig.',
    'Die ersten Schritte sind kurz und kräftig.',
    'Lass dir von einem Partner die Richtung zeigen, das übt die Reaktion.',
  ],
});
