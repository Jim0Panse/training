import { uebung } from '../uebung.js';
import { bergsteiger } from '../stuetz.js';

export default uebung(bergsteiger(), {
  haupt: ['bauch_oben', 'bauch_unten'], neben: ['quadrizeps', 'schulter_vorne', 'seitl_bauch'], geraet: 'Ohne Gerät, auf der Matte',
  phasen: {
    ab: ['Knie zur Brust', 'Einatmen', 'Zieh ein Knie zur Brust. Atme über mehrere Wechsel ein.'],
    hoch: ['Bein wechseln', 'Ausatmen', 'Streck das Bein zurück und zieh gleichzeitig das andere Knie nach vorn.'],
  },
  ausfuehrung: [
    'Geh in den Stütz, die Hände stehen unter den Schultern.',
    'Zieh ein Knie in Richtung Brust.',
    'Wechsle die Beine mit einem kleinen Sprung.',
    'Mach gleichmäßig weiter, bis die Zeit um ist.',
  ],
  achten: [
    'Die Hüfte bleibt auf Höhe der Schultern und hüpft nicht.',
    'Die Schultern bleiben über den Händen.',
    'Spann den Bauch die ganze Zeit an.',
    'Werd erst schneller, wenn der Rumpf ruhig bleibt.',
  ],
});
