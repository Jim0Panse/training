import { uebung } from '../uebung.js';
import { fahrrad } from '../rad.js';

export default uebung(fahrrad(), {
  haupt: ['quadrizeps'], neben: ['gesaess', 'beinbeuger', 'waden'], geraet: 'Fahrrad',
  phasen: {
    ab: ['Treten', 'Einatmen', 'Drück das Pedal gleichmäßig nach unten. Atme über mehrere Umdrehungen ein.'],
    hoch: ['Rund weitertreten', 'Ausatmen', 'Nimm das andere Bein mit hoch und tritt ohne Pause weiter.'],
  },
  ausfuehrung: [
    'Stell den Sattel so ein, dass das Knie unten noch leicht gebeugt ist.',
    'Fahr die ersten zehn Minuten locker.',
    'Schalte früh herunter und tritt lieber schneller als schwerer.',
    'Fahr zum Schluss ein paar Minuten ruhig aus.',
  ],
  achten: [
    'Trag einen Helm und mach dich mit Licht sichtbar.',
    'Die Ellbogen bleiben leicht gebeugt und fangen Stöße ab.',
    'Die Knie zeigen nach vorn, nicht nach außen.',
    'Trink auf längeren Fahrten regelmäßig.',
  ],
});
