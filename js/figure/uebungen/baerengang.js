import { uebung } from '../uebung.js';
import { baerengang } from '../schlitten.js';

export default uebung(baerengang(), {
  haupt: ['schulter_vorne', 'quadrizeps'], neben: ['bauch_oben', 'bauch_unten', 'trizeps', 'seitl_bauch'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Hand und Fuß vor', 'Einatmen', 'Setz eine Hand und den Fuß der anderen Seite nach vorn. Atme ruhig ein.'],
    hoch: ['Weiterkrabbeln', 'Ausatmen', 'Wechsle die Seite, die Knie bleiben knapp über dem Boden.'],
  },
  ausfuehrung: [
    'Geh in den Vierfüßlerstand und heb die Knie ein paar Zentimeter an.',
    'Setz die rechte Hand und den linken Fuß ein kleines Stück nach vorn.',
    'Wechsle dann die Seite und krabble gleichmäßig weiter.',
    'Geh ein paar Meter vor und wieder zurück.',
  ],
  achten: [
    'Der Rücken bleibt flach wie ein Tisch.',
    'Die Hüfte schwankt nicht zur Seite.',
    'Mach kleine Schritte.',
    'Spann den Bauch an und atme weiter.',
  ],
});
