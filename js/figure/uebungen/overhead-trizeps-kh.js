import { uebung } from '../uebung.js';
import { ueberKopfKH } from '../trizeps.js';

export default uebung(ueberKopfKH(), {
  haupt: ['trizeps'], geraet: 'Eine Kurzhantel, Bank mit kurzer Lehne',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Der Trizeps streckt die Ellbogen und hebt die Hantel über den Kopf.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Hantel langsam hinter den Kopf sinken, bis der Trizeps gedehnt ist.'],
  },
  ausfuehrung: [
    'Setz dich aufrecht hin, beide Füße stehen fest auf dem Boden.',
    'Leg beide Handflächen unter die obere Scheibe und heb die Hantel über den Kopf.',
    'Atme ein und lass sie langsam hinter den Kopf sinken.',
    'Atme aus und streck die Arme wieder.',
  ],
  achten: [
    'Die Oberarme bleiben neben dem Kopf und bewegen sich kaum.',
    'Die Ellbogen zeigen nach vorn oben.',
    'Prüf vorher, dass die Scheiben der Hantel fest sitzen.',
    'Mach kein Hohlkreuz, der Bauch bleibt angespannt.',
  ],
});
