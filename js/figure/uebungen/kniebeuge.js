import { uebung } from '../uebung.js';
import { kniebeuge } from '../kniebeuge.js';

export default uebung(kniebeuge('lh'), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['adduktoren', 'unterer_ruecken'], geraet: 'Langhantel auf dem Rücken',
  phasen: {
    hoch: ['Aufstehen', 'Ausatmen', 'Quadrizeps und Gesäß strecken Knie und Hüfte und drücken dich nach oben.'],
    ab: ['Beugen##Kniebeuge', 'Einatmen', 'Schieb die Hüfte nach hinten und unten, bis die Oberschenkel etwa waagerecht sind.'],
  },
  ausfuehrung: [
    'Leg die Stange auf den oberen Rücken und greif sie etwas weiter als schulterbreit.',
    'Stell dich schulterbreit hin, die Zehen zeigen leicht nach außen.',
    'Atme ein, spann den Bauch an und beug Hüfte und Knie gleichzeitig.',
    'Geh so tief, wie dein Rücken gerade bleibt.',
    'Atme aus und drück dich über den ganzen Fuß wieder hoch.',
  ],
  achten: [
    'Die Knie zeigen in Richtung der Zehen und kippen nicht nach innen.',
    'Die Fersen bleiben am Boden.',
    'Der Rücken bleibt gerade, die Brust zeigt nach vorn.',
    'Trainier im Rack mit Sicherungsstangen.',
  ],
});
