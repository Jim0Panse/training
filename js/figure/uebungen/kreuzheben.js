import { uebung } from '../uebung.js';
import { kreuzheben } from '../heben.js';

export default uebung(kreuzheben('lh'), {
  haupt: ['gesaess', 'beinbeuger', 'unterer_ruecken'], neben: ['quadrizeps', 'trapez', 'unterarme'], geraet: 'Langhantel vom Boden',
  phasen: {
    hoch: ['Heben', 'Ausatmen', 'Drück die Füße in den Boden und streck Knie und Hüfte. Die Stange bleibt dicht am Bein.'],
    ab: ['Ablassen', 'Einatmen', 'Schieb die Hüfte nach hinten und beug die Knie erst, wenn die Stange an ihnen vorbei ist.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin, die Stange ist über der Mitte der Füße.',
    'Beug Hüfte und Knie und greif die Stange knapp neben den Beinen.',
    'Zieh die Schultern nach unten und spann Bauch und Rücken an.',
    'Atme aus und heb die Stange, bis du aufrecht stehst.',
    'Atme ein und lass sie auf dem gleichen Weg wieder ab.',
  ],
  achten: [
    'Der Rücken bleibt von Anfang bis Ende gerade.',
    'Die Stange bleibt dicht an den Beinen.',
    'Hüfte und Schultern steigen gleichzeitig.',
    'Lehn dich oben nicht nach hinten.',
  ],
});
