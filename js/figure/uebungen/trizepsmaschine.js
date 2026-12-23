import { uebung } from '../uebung.js';
import { scottMaschine } from '../arme.js';

export default uebung(scottMaschine(true), {
  haupt: ['trizeps'], geraet: 'Trizepsmaschine mit Armpolster und Gewichtsblock',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Der Trizeps streckt die Ellbogen und drückt die Griffe nach unten.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Griffe langsam zurück, bis der Trizeps gedehnt ist.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Oberarme ganz auf dem Polster liegen.',
    'Die Ellbogen sind auf Höhe der Drehachse der Maschine.',
    'Atme aus und drück die Griffe nach unten, bis die Arme fast gestreckt sind.',
    'Atme ein und lass sie langsam wieder zurück.',
  ],
  achten: [
    'Die Oberarme bleiben die ganze Zeit auf dem Polster.',
    'Setz das Gewicht zwischen den Wiederholungen nicht ab.',
    'Zieh die Schultern nicht hoch.',
    'Streck die Arme am Ende nicht mit Schwung durch.',
  ],
});
