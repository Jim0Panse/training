import { uebung } from '../uebung.js';
import { barrenhang } from '../arme.js';

export default uebung(barrenhang(), {
  haupt: ['unterarme'], geraet: 'Dip-Barren, auf Zeit',
  phasen: {
    ab: ['Hängen und einatmen', 'Einatmen', 'Halt die Holme fest und atme ruhig in den Bauch.'],
    hoch: ['Hängen und ausatmen', 'Ausatmen', 'Atme langsam aus und lass Rücken und Schultern lang werden.'],
  },
  ausfuehrung: [
    'Setz dich zwischen die Holme und greif sie von außen, die Daumen liegen darum.',
    'Heb das Gesäß vom Boden und lass dich mit gestreckten Armen hängen.',
    'Die Füße stehen vorn auf und nehmen nur so viel Gewicht ab wie nötig.',
    'Atme gleichmäßig weiter und setz dich ab, bevor die Finger aufgehen.',
  ],
  achten: [
    'Schwerer wird es, wenn du die Beine streckst oder die Füße anhebst.',
    'Zieh die Schultern leicht nach unten, wenn das Hängen dort zieht.',
    'Halt nicht die Luft an.',
  ],
});
