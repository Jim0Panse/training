import { uebung } from '../uebung.js';
import { beugerLiegend } from '../beinmaschine.js';

export default uebung(beugerLiegend(), {
  haupt: ['beinbeuger'], geraet: 'Beinbeuger, liegend, mit Gewichtsblock',
  phasen: {
    hoch: ['Beugen', 'Ausatmen', 'Der Beinbeuger zieht die Rolle in Richtung Gesäß.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Rolle langsam sinken, bis die Knie fast gestreckt sind.'],
  },
  ausfuehrung: [
    'Leg dich auf den Bauch, die Knie sind knapp hinter der Kante auf Höhe der Drehachse.',
    'Stell die Rolle so ein, dass sie knapp über den Fersen liegt.',
    'Halte dich an den Griffen fest.',
    'Atme aus und zieh die Fersen in Richtung Gesäß.',
    'Atme ein und lass die Rolle langsam wieder sinken.',
  ],
  achten: [
    'Die Hüfte bleibt am Polster und hebt nicht ab.',
    'Arbeite ohne Schwung.',
    'Streck die Knie unten nicht ruckartig durch.',
    'Der Nacken bleibt locker.',
  ],
});
