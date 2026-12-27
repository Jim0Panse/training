import { uebung } from '../uebung.js';
import { weitsprung } from '../sprung.js';

export default uebung(weitsprung(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Ausholen', 'Einatmen', 'Schieb die Hüfte zurück und schwing die Arme weit nach hinten.'],
    hoch: ['Abspringen', 'Ausatmen', 'Neig dich vor und drück dich nach vorn oben ab.'],
    landen: ['Landen', 'Weiteratmen', 'Bring die Füße vor den Körper und fang dich tief ab.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit an eine Linie.',
    'Hol mit Hüfte und Armen kräftig Schwung.',
    'Spring explosiv schräg nach vorn oben und zieh die Beine nach vorn.',
    'Lande mit beiden Füßen und bleib stehen.',
  ],
  achten: [
    'Die Arme schwingen kräftig mit.',
    'Lande weich, die Knie bleiben über den Füßen.',
    'Fall nach der Landung nicht nach hinten.',
    'Spring auf einem Boden, der nicht rutscht.',
  ],
});
