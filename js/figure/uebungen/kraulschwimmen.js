import { uebung } from '../uebung.js';
import { kraulen } from '../schwimmen.js';

export default uebung(kraulen(), {
  haupt: ['latissimus'], neben: ['brust', 'trizeps', 'schulter_vorne', 'schulter_hinten', 'gesaess'], geraet: 'Schwimmbecken',
  phasen: {
    ab: ['Zur Seite atmen', 'Einatmen', 'Dreh den Kopf mit dem Körper zur Seite und atme kurz und tief ein.'],
    hoch: ['Ziehen', 'Ins Wasser ausatmen', 'Schau nach unten und zieh den Arm unter dem Körper bis zur Hüfte durch.'],
  },
  ausfuehrung: [
    'Leg dich flach und lang ins Wasser, der Blick geht nach unten.',
    'Tauch die Hand vor der Schulter ein und streck den Arm nach vorn.',
    'Zieh mit hohem Ellbogen unter dem Körper nach hinten.',
    'Heb den Ellbogen aus dem Wasser und führ den Arm locker nach vorn.',
  ],
  achten: [
    'Der Körper dreht sich bei jedem Zug mit.',
    'Der Beinschlag ist klein und kommt aus der Hüfte.',
    'Dreh den Kopf nur zur Seite, heb ihn nicht an.',
    'Atme unter Wasser ganz aus.',
  ],
});
