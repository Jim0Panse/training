import { uebung } from '../uebung.js';
import { kniebeuge } from '../kniebeuge.js';

export default uebung(kniebeuge('frei'), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Aufstehen', 'Ausatmen', 'Quadrizeps und Gesäß strecken Knie und Hüfte.'],
    ab: ['Beugen##Kniebeuge', 'Einatmen', 'Schieb die Hüfte nach hinten und unten. Die Arme gehen als Gegengewicht nach vorn.'],
  },
  ausfuehrung: [
    'Stell dich schulterbreit hin, die Zehen zeigen leicht nach außen.',
    'Atme ein, beug Hüfte und Knie und heb die Arme nach vorn.',
    'Geh so tief, wie dein Rücken gerade bleibt.',
    'Atme aus und drück dich über den ganzen Fuß wieder hoch.',
  ],
  achten: [
    'Die Knie zeigen in Richtung der Zehen.',
    'Die Fersen bleiben am Boden.',
    'Der Rücken bleibt gerade, der Blick geht nach vorn.',
    'Geh langsam runter, dann wird die Übung schwerer.',
  ],
});
