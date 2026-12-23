import { uebung } from '../uebung.js';
import { nadel } from '../boden.js';

export default uebung(nadel(), {
  haupt: ['trapez', 'schulter_hinten'], neben: ['latissimus'], geraet: 'Matte',
  phasen: {
    hoch: ['Einfädeln', 'Ausatmen', 'Schieb den Arm unter dem Körper hindurch, bis die Schulter aufliegt.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter und lass die Schulter schwer werden.'],
    ab: ['Zurück', 'Einatmen', 'Zieh den Arm wieder heraus und komm hoch.'],
  },
  ausfuehrung: [
    'Geh in den Vierfüßlerstand.',
    'Schieb einen Arm mit der Handfläche nach oben unter dem Körper hindurch.',
    'Leg Schulter und Kopf seitlich auf der Matte ab.',
    'Bleib ein paar Atemzüge und wechsel dann die Seite.',
  ],
  achten: [
    'Die Hüfte bleibt über den Knien.',
    'Die andere Hand gibt nur leichten Druck.',
    'Leg kein Gewicht auf den Nacken.',
    'Dreh dich aus dem oberen Rücken, nicht aus der Hüfte.',
  ],
});
