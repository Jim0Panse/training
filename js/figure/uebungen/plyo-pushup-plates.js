import { uebung } from '../uebung.js';
import { aufScheiben } from '../stuetz.js';

export default uebung(aufScheiben(), {
  haupt: ['brust'], neben: ['trizeps', 'schulter_vorne'], geraet: 'Zwei Hantelscheiben',
  phasen: {
    hoch: ['Abdrücken', 'Ausatmen', 'Drück dich so kräftig hoch, dass beide Hände abheben.'],
    ab: ['Landen und absenken', 'Einatmen', 'Lande weich mit gebeugten Armen und geh direkt wieder tief.'],
  },
  ausfuehrung: [
    'Leg zwei flache Hantelscheiben links und rechts neben deine Hände.',
    'Senk dich ab und drück dich so schnell wie möglich hoch.',
    'Lande mit beiden Händen gleichzeitig auf den Scheiben.',
    'Geh wieder tief und spring mit den Händen zurück auf den Boden.',
  ],
  achten: [
    'Die Scheiben liegen fest und rutschen nicht.',
    'Lande nie mit gestreckten Armen.',
    'Der Körper bleibt gerade wie ein Brett.',
    'Fang mit dünnen Scheiben an.',
  ],
});
