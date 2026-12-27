import { uebung } from '../uebung.js';
import { schrittSeitlich } from '../sprung.js';

export default uebung(schrittSeitlich(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'waden'], geraet: 'Ohne Gerät, eine Linie am Boden hilft',
  phasen: {
    ab: ['Tief gehen', 'Einatmen', 'Fang dich weich in der Schrittstellung ab und sink tief.'],
    hoch: ['Zur Seite springen', 'Ausatmen', 'Drück dich mit beiden Beinen ab und spring über die Linie.'],
  },
  ausfuehrung: [
    'Stell dich in Schrittstellung neben eine Linie, das hintere Knie zeigt zum Boden.',
    'Senk dich ab, bis das vordere Bein etwa im rechten Winkel steht.',
    'Spring explosiv zur Seite über die Linie, die Schrittstellung bleibt gleich.',
    'Lande weich, fang den Schwung ab und spring zurück.',
    'Wechsel nach der Hälfte das vordere Bein.',
  ],
  achten: [
    'Das vordere Knie bleibt über dem Fuß und kippt nicht nach innen.',
    'Der Oberkörper bleibt aufrecht und ruhig.',
    'Spring erst weiter, wenn du sicher stehst.',
    'Fang mit kleinen Sprüngen an und werde dann weiter.',
  ],
});
