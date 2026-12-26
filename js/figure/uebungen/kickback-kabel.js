import { uebung } from '../uebung.js';
import { kickbackKabel } from '../heben.js';

export default uebung(kickbackKabel(), {
  haupt: ['gesaess'], neben: ['beinbeuger'], geraet: 'Kabelzug mit Fußschlaufe, Rolle unten',
  phasen: {
    hoch: ['Zurückführen', 'Ausatmen', 'Das Gesäß zieht das Bein nach hinten.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass das Bein langsam wieder nach vorn, bis es knapp vor dem Standbein ist.'],
  },
  ausfuehrung: [
    'Stell die Rolle ganz nach unten und mach die Schlaufe am Knöchel fest.',
    'Halt dich am Turm fest und neig dich leicht nach vorn.',
    'Atme aus und führ das Bein nach hinten.',
    'Atme ein und lass es langsam wieder nach vorn.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Rücken bleibt gerade, mach kein Hohlkreuz.',
    'Das Becken dreht sich nicht auf.',
    'Hol keinen Schwung.',
    'Das Knie des Standbeins ist leicht gebeugt.',
  ],
});
