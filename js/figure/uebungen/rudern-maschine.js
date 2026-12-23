import { uebung } from '../uebung.js';
import { rudermaschine } from '../rudersitz.js';

export default uebung(rudermaschine(), {
  haupt: ['latissimus', 'trapez'], neben: ['schulter_hinten', 'bizeps'], geraet: 'Rudermaschine mit Brustpolster und Gewichtsblock',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Griffe nach hinten und die Schulterblätter zusammen. Die Brust bleibt am Polster.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Griffe langsam nach vorn, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Griffe auf Höhe der unteren Brust sind.',
    'Stell das Polster so ein, dass du die Griffe mit gestreckten Armen erreichst.',
    'Leg die Brust an und stell die Füße fest auf den Boden.',
    'Atme aus und zieh die Griffe neben den Körper.',
    'Atme ein und lass sie langsam nach vorn.',
  ],
  achten: [
    'Die Brust bleibt am Polster, sonst zieht der untere Rücken mit.',
    'Zieh die Schultern nicht zu den Ohren.',
    'Lass die Gewichte vorn nicht aufsetzen.',
    'Halt hinten kurz inne.',
  ],
});
