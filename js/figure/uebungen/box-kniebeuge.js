import { uebung } from '../uebung.js';
import { kniebeuge } from '../kniebeuge.js';

export default uebung(kniebeuge('box'), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'beinbeuger', 'unterer_ruecken'], geraet: 'Langhantel, Kasten auf Kniehöhe',
  phasen: {
    hoch: ['Aufstehen', 'Ausatmen', 'Drück dich ohne Schwung vom Kasten hoch.'],
    ab: ['Hinsetzen', 'Einatmen', 'Schieb die Hüfte weit nach hinten und setz dich kontrolliert auf den Kasten.'],
  },
  ausfuehrung: [
    'Stell einen Kasten hinter dich, etwa so hoch wie deine Knie.',
    'Leg die Stange auf den oberen Rücken und stell dich etwas weiter als schulterbreit hin.',
    'Atme ein, schieb die Hüfte nach hinten und setz dich langsam ab.',
    'Bleib unten kurz sitzen und halt die Spannung.',
    'Atme aus und steh wieder auf.',
  ],
  achten: [
    'Lass dich nicht auf den Kasten fallen.',
    'Die Unterschenkel bleiben fast senkrecht.',
    'Bauch und Rücken bleiben auch im Sitzen angespannt.',
    'Schaukle nicht, um aufzustehen.',
  ],
});
