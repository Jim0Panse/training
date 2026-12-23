import { uebung } from '../uebung.js';
import { stuetz } from '../stuetz.js';

export default uebung(stuetz({ handX: 0.075, finger: [-0.5, 0, 1], pol: [0.75, 0.2, -0.9], tief: 0.2 }), {
  haupt: ['trizeps', 'brust'], neben: ['schulter_vorne', 'bauch_oben', 'bauch_unten'], geraet: 'Matte',
  phasen: {
    hoch: ['Hochdrücken', 'Ausatmen', 'Trizeps und Brust drücken den Körper nach oben.'],
    ab: ['Absenken', 'Einatmen', 'Senk den ganzen Körper ab, bis die Brust knapp über den Händen ist.'],
  },
  ausfuehrung: [
    'Stell die Hände unter die Brust, Daumen und Zeigefinger bilden eine Raute.',
    'Streck die Beine nach hinten, der Körper ist eine gerade Linie.',
    'Atme ein und senk dich ab, die Ellbogen gehen nah am Körper nach hinten.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Die Hüfte hängt nicht durch und steht nicht hoch.',
    'Schmerzen die Handgelenke, stell die Hände etwas weiter auseinander.',
    'Spann Bauch und Gesäß an.',
    'Auf den Knien wird die Übung leichter.',
  ],
});
