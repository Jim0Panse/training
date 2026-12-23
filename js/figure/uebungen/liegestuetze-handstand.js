import { uebung } from '../uebung.js';
import { handstand } from '../schulter.js';

export default uebung(handstand(), {
  haupt: ['schulter_vorne'], neben: ['trizeps', 'schulter_seite'], geraet: 'Wand und Matte, eigenes Gewicht',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk dich langsam ab, bis der Kopf fast die Matte berührt.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Schultern und Trizeps drücken deinen ganzen Körper nach oben.'],
  },
  ausfuehrung: [
    'Setz die Hände etwas weiter als schulterbreit eine Handlänge vor der Wand auf.',
    'Schwing dich in den Handstand, die Fersen lehnen an der Wand.',
    'Spann Bauch und Gesäß an, der Körper ist gerade.',
    'Atme ein und senk dich langsam ab, bis der Kopf fast die Matte berührt.',
    'Atme aus und drück dich wieder hoch.',
  ],
  achten: [
    'Übe zuerst den ruhigen Handstand an der Wand.',
    'Leg etwas Weiches unter den Kopf.',
    'Lass dich nie fallen, brems den ganzen Weg.',
    'Hör auf, bevor die Kraft ganz weg ist, und steig kontrolliert ab.',
  ],
});
