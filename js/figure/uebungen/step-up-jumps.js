import { uebung } from '../uebung.js';
import { stufenwechsel } from '../sprung.js';

export default uebung(stufenwechsel(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Kasten',
  phasen: {
    ab: ['Aufsetzen', 'Einatmen', 'Setz einen Fuß auf den Kasten und fang dich weich ab.'],
    hoch: ['Abspringen', 'Ausatmen', 'Drück dich vom Kasten hoch und tausch in der Luft die Beine.'],
  },
  ausfuehrung: [
    'Stell einen Fuß ganz auf einen niedrigen Kasten.',
    'Drück dich mit diesem Bein explosiv nach oben ab.',
    'Tausch in der Luft die Beine.',
    'Lande mit dem anderen Fuß auf dem Kasten und spring weiter.',
  ],
  achten: [
    'Die Kraft kommt aus dem Bein auf dem Kasten.',
    'Der ganze Fuß steht auf dem Kasten.',
    'Die Arme schwingen gegengleich mit.',
    'Der Oberkörper bleibt fast aufrecht.',
  ],
});
