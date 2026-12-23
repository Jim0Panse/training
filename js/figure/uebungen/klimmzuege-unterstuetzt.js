import { uebung } from '../uebung.js';
import { hang } from '../hang.js';

export default uebung(hang({ griff: 'ober', hilfe: true }), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez', 'schulter_hinten', 'unterarme'], geraet: 'Maschine für Dips und Klimmzüge, mit Kniepolster und Gewichtsblock',
  phasen: {
    hoch: ['Hochziehen', 'Ausatmen', 'Der Latissimus zieht dich hoch. Das Kniepolster nimmt dir einen Teil deines Gewichts ab.'],
    ab: ['Ablassen', 'Einatmen', 'Lass dich langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell das Gewicht ein. Mehr Gewicht heißt hier mehr Hilfe.',
    'Greif die Stange etwas weiter als schulterbreit und knie dich nacheinander auf das Polster.',
    'Zieh die Schultern leicht nach unten.',
    'Atme aus und zieh die Ellbogen nach unten, bis das Kinn über der Stange ist.',
    'Atme ein und lass dich langsam wieder ab.',
  ],
  achten: [
    'Drück dich nicht mit den Knien ab, die Arbeit macht der Rücken.',
    'Halte dich beim Auf- und Absteigen gut fest, das Polster schnellt sonst hoch.',
    'Die Hüfte bleibt gestreckt.',
    'Nimm nach und nach weniger Hilfe, bis freie Klimmzüge klappen.',
  ],
});
