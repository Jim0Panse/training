import { uebung } from '../uebung.js';
import { seithebenMaschine } from '../schultermaschine.js';

export default uebung(seithebenMaschine(), {
  haupt: ['schulter_seite'], neben: ['trapez'], geraet: 'Seithebe-Maschine mit Gewichtsblock',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Drück mit Ellbogen und Unterarmen die Rollen nach außen und oben.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Rollen langsam zurück, bis die Arme fast am Körper sind.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Schultern auf Höhe der Drehachsen sind.',
    'Setz dich an die Lehne und leg die Unterarme von innen an die Rollen.',
    'Halt die Griffe locker, die Ellbogen sind rechtwinklig gebeugt.',
    'Atme aus und heb die Ellbogen bis auf Schulterhöhe.',
    'Atme ein und lass sie langsam zurück.',
  ],
  achten: [
    'Drück mit den Ellbogen, nicht mit den Händen.',
    'Der Rücken bleibt an der Lehne.',
    'Zieh die Schultern nicht zu den Ohren.',
    'Halt oben kurz inne.',
  ],
});
