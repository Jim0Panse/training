import { uebung } from '../uebung.js';
import { wechsel } from '../sprung.js';

export default uebung(wechsel(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger', 'adduktoren'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Tief gehen', 'Einatmen', 'Sink in den Ausfallschritt und fang dich weich ab.'],
    hoch: ['Beine wechseln', 'Ausatmen', 'Spring hoch und tausch in der Luft die Beine.'],
  },
  ausfuehrung: [
    'Geh in einen Ausfallschritt.',
    'Drück dich mit beiden Beinen explosiv nach oben ab.',
    'Tausch in der Luft die Beine.',
    'Lande weich im Ausfallschritt und spring direkt weiter.',
  ],
  achten: [
    'Der Oberkörper bleibt aufrecht.',
    'Das vordere Knie bleibt über dem Fuß.',
    'Das hintere Knie stößt nicht auf den Boden.',
    'Lande leise, die Arme schwingen gegengleich mit.',
  ],
});
