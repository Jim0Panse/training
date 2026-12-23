import { uebung } from '../uebung.js';
import { laufbandLaufen } from '../laufen.js';

export default uebung(laufbandLaufen(), {
  haupt: ['quadrizeps', 'waden'], neben: ['gesaess', 'beinbeuger'], geraet: 'Laufband',
  phasen: {
    ab: ['Aufsetzen', 'Einatmen', 'Setz den Fuß weich unter dem Körper auf. Atme ruhig über mehrere Schritte ein.'],
    hoch: ['Abdrücken', 'Ausatmen', 'Drück dich über den Ballen nach vorn ab und atme über mehrere Schritte aus.'],
  },
  ausfuehrung: [
    'Steig auf die Ränder, starte das Band langsam und klemm den Sicherheitsclip an.',
    'Geh los und steiger das Tempo, bis du locker läufst.',
    'Lauf in der Mitte des Bandes und schau nach vorn.',
    'Werd zum Schluss langsamer und geh ein paar Minuten aus.',
  ],
  achten: [
    'Halt dich beim Laufen nicht an den Griffen fest.',
    'Mach eher kurze, schnelle Schritte als lange.',
    'Die Schultern sind locker, die Arme schwingen neben dem Körper.',
    'Ein Prozent Steigung kommt dem Laufen im Freien nahe.',
  ],
});
