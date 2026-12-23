import { uebung } from '../uebung.js';
import { rumaenisch } from '../heben.js';

export default uebung(rumaenisch('lh'), {
  haupt: ['beinbeuger', 'gesaess'], neben: ['unterer_ruecken'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Aufrichten', 'Ausatmen', 'Beinbeuger und Gesäß strecken die Hüfte und richten dich auf.'],
    ab: ['Absenken', 'Einatmen', 'Schieb die Hüfte weit nach hinten, bis du die Dehnung hinten im Oberschenkel spürst.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin und halt die Stange vor den Oberschenkeln.',
    'Beug die Knie leicht und lass sie so.',
    'Atme ein, schieb die Hüfte nach hinten und lass die Stange an den Beinen entlang gleiten.',
    'Atme aus und schieb die Hüfte wieder nach vorn.',
  ],
  achten: [
    'Die Bewegung kommt aus der Hüfte, nicht aus den Knien.',
    'Der Rücken bleibt gerade.',
    'Die Stange bleibt dicht an den Beinen.',
    'Geh nur so tief, wie der Rücken gerade bleibt.',
  ],
});
