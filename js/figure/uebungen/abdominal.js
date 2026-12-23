import { uebung } from '../uebung.js';
import { bauchmaschine } from '../bauch.js';

export default uebung(bauchmaschine(), {
  haupt: ['bauch_oben'], neben: ['bauch_unten'], geraet: 'Bauchmaschine mit Gewichtsblock',
  phasen: {
    hoch: ['Einrollen', 'Ausatmen', 'Die Bauchmuskeln ziehen den Brustkorb in Richtung Becken.'],
    ab: ['Aufrollen', 'Einatmen', 'Lass die Griffe langsam zurück, ohne das Gewicht ganz abzusetzen.'],
  },
  ausfuehrung: [
    'Stell den Sitz so ein, dass die Drehachse auf Höhe der Taille ist.',
    'Setz dich hin, der untere Rücken liegt am Polster.',
    'Halte dich an den Griffen neben den Schultern fest.',
    'Atme aus und roll den Oberkörper nach vorn ein.',
    'Atme ein und lass ihn langsam wieder zurück.',
  ],
  achten: [
    'Die Kraft kommt aus dem Bauch, nicht aus den Armen.',
    'Leg dir eine Hantelscheibe auf die Füße, damit sie nicht vom Boden abheben.',
    'Der untere Rücken bleibt am Polster.',
    'Arbeite langsam und ohne Schwung.',
    'Zieh das Kinn nicht auf die Brust.',
  ],
});
