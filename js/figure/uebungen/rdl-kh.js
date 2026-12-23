import { uebung } from '../uebung.js';
import { rumaenisch } from '../heben.js';

export default uebung(rumaenisch('kh'), {
  haupt: ['beinbeuger', 'gesaess'], neben: ['unterer_ruecken'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Aufrichten', 'Ausatmen', 'Beinbeuger und Gesäß strecken die Hüfte und richten dich auf.'],
    ab: ['Absenken', 'Einatmen', 'Schieb die Hüfte weit nach hinten, die Hanteln gleiten vor den Beinen nach unten.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin und halt die Hanteln vor den Oberschenkeln.',
    'Beug die Knie leicht und lass sie so.',
    'Atme ein, schieb die Hüfte nach hinten und senk die Hanteln.',
    'Atme aus und schieb die Hüfte wieder nach vorn.',
  ],
  achten: [
    'Die Bewegung kommt aus der Hüfte, nicht aus den Knien.',
    'Der Rücken bleibt gerade.',
    'Die Hanteln bleiben dicht an den Beinen.',
    'Die Schultern bleiben hinten, zieh nicht mit den Armen.',
  ],
});
