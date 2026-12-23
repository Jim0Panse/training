import { uebung } from '../uebung.js';
import { schulterpresse } from '../schultermaschine.js';

export default uebung(schulterpresse(), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trizeps'], geraet: 'Schulterpresse mit Gewichtsblock',
  phasen: {
    hoch: ['Drücken', 'Ausatmen', 'Vordere Schulter und Trizeps drücken die Griffe nach oben.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Griffe langsam bis auf Schulterhöhe zurück.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Griffe etwa auf Schulterhöhe sind.',
    'Setz dich mit dem ganzen Rücken an die Lehne und stell die Füße fest auf.',
    'Atme aus und drück die Griffe nach oben, bis die Arme fast gestreckt sind.',
    'Atme ein und lass sie langsam zurück.',
  ],
  achten: [
    'Der untere Rücken bleibt an der Lehne.',
    'Zieh die Schultern nicht zu den Ohren.',
    'Streck die Ellbogen oben nicht mit einem Ruck durch.',
    'Lass die Gewichte unten nicht aufsetzen.',
  ],
});
