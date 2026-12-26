import { uebung } from '../uebung.js';
import { kniebeuge } from '../kniebeuge.js';

export default uebung(kniebeuge('front'), {
  haupt: ['quadrizeps'], neben: ['gesaess', 'bauch_oben', 'bauch_unten'], geraet: 'Langhantel vorn auf den Schultern',
  phasen: {
    hoch: ['Aufstehen', 'Ausatmen', 'Der Quadrizeps streckt die Knie. Die Ellbogen bleiben dabei hoch.'],
    ab: ['Beugen##Kniebeuge', 'Einatmen', 'Setz dich senkrecht nach unten, der Oberkörper bleibt fast aufrecht.'],
  },
  ausfuehrung: [
    'Leg die Stange vorn auf die Schultermuskeln und kreuz die Arme: Jede Hand hält sie vor der anderen Schulter fest.',
    'Heb die Ellbogen, bis sie nach vorn zeigen.',
    'Stell dich schulterbreit hin, die Zehen zeigen leicht nach außen.',
    'Atme ein und geh gerade nach unten.',
    'Atme aus und drück dich wieder hoch, die Ellbogen führen nach oben.',
  ],
  achten: [
    'Die Ellbogen bleiben hoch, sonst rollt die Stange nach vorn.',
    'Die Stange liegt auf den Schultern, die Hände halten sie nur fest.',
    'Die Knie zeigen in Richtung der Zehen.',
    'Die Fersen bleiben am Boden.',
  ],
});
