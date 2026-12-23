import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'schraeg', mit: 'multipresse' }), {
  haupt: ['brust', 'schulter_vorne'], neben: ['trizeps'], geraet: 'Multipresse und Schrägbank',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk die geführte Stange langsam zur oberen Brust.'],
    hoch: ['Drücken', 'Ausatmen', 'Obere Brust und vordere Schulter drücken die Stange an den Führungen nach oben.'],
  },
  ausfuehrung: [
    'Stell die Lehne auf etwa 30 Grad und schieb die Bank so, dass die Stange über der oberen Brust läuft.',
    'Stell die Sicherungen knapp unter Brusthöhe ein.',
    'Greif etwas weiter als schulterbreit und dreh die Stange aus den Haken.',
    'Atme ein und senk sie langsam zur oberen Brust ab.',
    'Atme aus und drück sie wieder hoch. Zum Schluss drehst du sie zurück in die Haken.',
  ],
  achten: [
    'Die Stange soll nicht am Hals landen. Schieb sonst die Bank etwas zurück.',
    'Gesäß und Schulterblätter bleiben am Polster.',
    'Die Ellbogen bleiben unter der Stange.',
    'Die Ellbogen oben nicht hart durchstrecken.',
  ],
});
