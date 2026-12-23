import { uebung } from '../uebung.js';
import { goodMorning } from '../heben.js';

export default uebung(goodMorning(), {
  haupt: ['beinbeuger', 'gesaess'], neben: ['unterer_ruecken'], geraet: 'Langhantel auf dem Rücken',
  phasen: {
    hoch: ['Aufrichten', 'Ausatmen', 'Beinbeuger und Gesäß strecken die Hüfte und richten dich auf.'],
    ab: ['Vorbeugen', 'Einatmen', 'Schieb die Hüfte nach hinten und beug den geraden Rücken nach vorn.'],
  },
  ausfuehrung: [
    'Leg die Stange auf den oberen Rücken und greif sie fest.',
    'Stell dich hüftbreit hin, die Knie sind leicht gebeugt.',
    'Atme ein, schieb die Hüfte nach hinten und beug dich vor.',
    'Atme aus und schieb die Hüfte wieder nach vorn.',
  ],
  achten: [
    'Fang mit sehr wenig Gewicht an.',
    'Der Rücken bleibt gerade und angespannt.',
    'Geh nur so tief, wie du die Dehnung gut aushältst.',
    'Die Stange liegt fest auf dem oberen Rücken, nicht auf dem Hals.',
  ],
});
