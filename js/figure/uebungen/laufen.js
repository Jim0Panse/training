import { uebung } from '../uebung.js';
import { laufen } from '../laufen.js';

export default uebung(laufen(), {
  haupt: ['quadrizeps', 'waden'], neben: ['gesaess', 'beinbeuger'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Aufsetzen', 'Einatmen', 'Setz den Fuß weich unter dem Körper auf.'],
    hoch: ['Abdrücken', 'Ausatmen', 'Drück dich über den Ballen nach vorn ab.'],
  },
  ausfuehrung: [
    'Geh ein paar Minuten zügig, dann lauf locker los.',
    'Lauf aufrecht und schau nach vorn.',
    'Halt ein Tempo, bei dem du noch reden kannst.',
    'Lauf zum Schluss langsam aus.',
  ],
  achten: [
    'Mach eher kurze, schnelle Schritte als lange.',
    'Der Fuß setzt unter dem Körper auf, nicht weit davor.',
    'Die Schultern sind locker, die Hände leicht geschlossen.',
    'Steiger den Umfang langsam von Woche zu Woche.',
  ],
});
