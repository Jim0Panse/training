import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ eng: true }), {
  haupt: ['trizeps', 'brust'], neben: ['schulter_vorne'], geraet: 'Langhantel, flache Bank mit Ablage',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Trizeps und Brust drücken die Stange nach oben, die Ellbogen bleiben dicht am Körper.'],
    ab: ['Ablassen', 'Einatmen', 'Senk die Stange langsam zur unteren Brust, die Ellbogen gehen am Körper vorbei nach unten.'],
  },
  ausfuehrung: [
    'Leg dich auf die Bank, die Augen sind unter der Stange.',
    'Greif etwa schulterbreit, die Handgelenke stehen gerade über den Unterarmen.',
    'Heb die Stange aus der Ablage und halt sie über den Schultern.',
    'Atme ein und senk sie langsam zur unteren Brust.',
    'Atme aus und drück sie wieder hoch.',
  ],
  achten: [
    'Greif nicht enger als schulterbreit, sonst knicken die Handgelenke ab.',
    'Die Ellbogen bleiben nah am Körper.',
    'Die Schulterblätter bleiben hinten und unten.',
    'Trainier mit Sicherung oder mit einer Person, die hilft.',
  ],
});
