import { uebung } from '../uebung.js';
import { scottMaschine } from '../arme.js';

export default uebung(scottMaschine(), {
  haupt: ['bizeps'], neben: ['unterarme'], geraet: 'Scott-Maschine mit Gewichtsblock',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Der Bizeps zieht den Griff nach oben, die Oberarme bleiben auf dem Polster.'],
    ab: ['Ablassen', 'Einatmen', 'Lass den Griff langsam ab, bis die Arme fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Oberarme ganz aufliegen.',
    'Setz dich so, dass die Ellbogen auf Höhe der Drehachse sind.',
    'Greif die Griffe von unten.',
    'Atme aus und beug die Arme.',
    'Atme ein und lass den Griff langsam wieder ab.',
  ],
  achten: [
    'Die Oberarme heben nicht vom Polster ab.',
    'Lass die Gewichte unten nicht aufsetzen.',
    'Die Schultern bleiben tief.',
    'Halt oben kurz und spann den Bizeps an.',
  ],
});
