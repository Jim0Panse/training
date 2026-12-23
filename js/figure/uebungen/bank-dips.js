import { uebung } from '../uebung.js';
import { bankDips } from '../trizeps.js';

export default uebung(bankDips(), {
  haupt: ['trizeps'], neben: ['schulter_vorne', 'brust'], geraet: 'Flachbank',
  phasen: {
    hoch: ['Hochdrücken', 'Ausatmen', 'Der Trizeps streckt die Arme und hebt dich nach oben.'],
    ab: ['Absenken', 'Einatmen', 'Beug die Ellbogen und senk dich dicht an der Bank ab.'],
  },
  ausfuehrung: [
    'Stütz die Hände neben der Hüfte auf die Bankkante, die Finger zeigen nach vorn.',
    'Stell die Fersen vor dir auf, die Beine sind fast gestreckt.',
    'Atme ein und senk dich ab, bis die Oberarme fast waagerecht sind.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Der Rücken bleibt dicht an der Bank.',
    'Die Ellbogen zeigen nach hinten, nicht zur Seite.',
    'Geh nicht tiefer, wenn es vorne in der Schulter zieht.',
    'Mit gebeugten Knien wird die Übung leichter.',
  ],
});
