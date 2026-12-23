import { uebung } from '../uebung.js';
import { drueckenMulti } from '../schulter.js';

export default uebung(drueckenMulti(), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trizeps'], geraet: 'Multipresse und Bank mit hoher Lehne',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Drück die Stange in der Führung nach oben, bis die Arme fast gestreckt sind.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam bis auf Kinnhöhe ab.'],
  },
  ausfuehrung: [
    'Stell die Bank so in die Multipresse, dass die Stange dicht vor dem Gesicht läuft.',
    'Stell die Lehne fast senkrecht und setz dich mit dem ganzen Rücken daran.',
    'Greif etwas weiter als schulterbreit und entriegele die Stange.',
    'Atme aus und drück sie nach oben.',
    'Atme ein und lass sie langsam bis auf Kinnhöhe ab.',
  ],
  achten: [
    'Stell die Sicherungen knapp unter dem tiefsten Punkt ein.',
    'Die Unterarme bleiben senkrecht unter der Stange.',
    'Der untere Rücken bleibt an der Lehne.',
    'Verriegele die Stange, bevor du loslässt.',
  ],
});
