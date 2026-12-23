import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'flach', mit: 'multipresse' }), {
  haupt: ['brust'], neben: ['schulter_vorne', 'trizeps'], geraet: 'Multipresse und Flachbank',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk die geführte Stange langsam zur unteren Brust.'],
    hoch: ['Drücken', 'Ausatmen', 'Die Brust drückt die Stange an den Führungen senkrecht nach oben.'],
  },
  ausfuehrung: [
    'Stell die Bank so, dass die Stange genau über der unteren Brust läuft.',
    'Stell die Sicherungen knapp unter Brusthöhe ein.',
    'Greif etwas weiter als schulterbreit und dreh die Stange aus den Haken.',
    'Atme ein und senk sie langsam zur Brust ab.',
    'Atme aus und drück sie wieder hoch. Zum Schluss drehst du sie zurück in die Haken.',
  ],
  achten: [
    'Prüfe die Stellung der Bank erst ohne Gewicht, weil die Stange nur senkrecht läuft.',
    'Schulterblätter und Gesäß bleiben auf der Bank.',
    'Die Unterarme stehen unten senkrecht.',
    'Die Ellbogen oben nicht hart durchstrecken.',
  ],
});
