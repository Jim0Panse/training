import { uebung } from '../uebung.js';
import { stirn } from '../trizeps.js';

export default uebung(stirn(), {
  haupt: ['trizeps'], geraet: 'SZ-Stange, flache Bank',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Der Trizeps streckt die Ellbogen und drückt die Stange nach oben.'],
    ab: ['Ablassen', 'Einatmen', 'Beug nur die Ellbogen und lass die Stange langsam zur Stirn oder knapp dahinter sinken.'],
  },
  ausfuehrung: [
    'Leg dich auf die Bank, die Füße stehen fest auf dem Boden.',
    'Greif die SZ-Stange an den schrägen Stellen und streck die Arme über den Schultern.',
    'Atme ein und lass die Stange zur Stirn oder knapp dahinter sinken.',
    'Atme aus und streck die Arme wieder.',
  ],
  achten: [
    'Die Oberarme bleiben ruhig und leicht nach hinten geneigt.',
    'Die Ellbogen zeigen zur Decke und gehen nicht nach außen.',
    'Lass die Stange langsam ab, sie ist direkt über deinem Kopf.',
    'Nimm eine Hilfe oder weniger Gewicht, wenn du unsicher bist.',
  ],
});
