import { uebung } from '../uebung.js';
import { kickback } from '../trizeps.js';

export default uebung(kickback(), {
  haupt: ['trizeps'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Der Trizeps streckt die Ellbogen und hebt die Hanteln nach hinten.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass die Unterarme langsam sinken, bis sie senkrecht hängen.'],
  },
  ausfuehrung: [
    'Beug dich mit geradem Rücken vor, die Knie sind leicht gebeugt.',
    'Leg die Oberarme an den Körper, die Unterarme hängen senkrecht.',
    'Atme aus und streck die Arme nach hinten, bis sie gerade sind.',
    'Halt kurz und spann den Trizeps an.',
    'Atme ein und lass die Hanteln langsam wieder sinken.',
  ],
  achten: [
    'Die Oberarme bleiben am Körper und bewegen sich nicht.',
    'Schwing nicht, leichte Hanteln reichen hier.',
    'Der Rücken bleibt gerade.',
    'Der Nacken bleibt lang, der Blick geht zum Boden.',
  ],
});
