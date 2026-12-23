import { uebung } from '../uebung.js';
import { raupe } from '../beindehnung.js';

export default uebung(raupe(), {
  haupt: ['beinbeuger'], neben: ['waden', 'bauch_oben', 'bauch_unten', 'schulter_vorne'], geraet: 'Matte',
  phasen: {
    hoch: ['Vorbeugen', 'Ausatmen', 'Beug dich vor, bis die Hände den Boden berühren.'],
    laufen: ['Nach vorn laufen', 'Weiteratmen', 'Lauf mit den Händen in kleinen Schritten nach vorn.'],
    stuetz: ['Liegestützposition', 'Einatmen', 'Bleib kurz mit geradem Körper im Stütz.'],
    zurueck: ['Zurücklaufen', 'Weiteratmen', 'Lauf mit den Händen zurück zu den Füßen.'],
    ab: ['Aufrichten', 'Einatmen', 'Roll dich auf und stell dich gerade hin.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin und beug dich nach vorn.',
    'Setz die Hände vor den Füßen auf und lauf mit ihnen nach vorn.',
    'Spann in der Liegestützposition den ganzen Körper an.',
    'Lauf mit den Händen zurück und richte dich auf.',
  ],
  achten: [
    'Die Beine bleiben so gestreckt, wie es geht.',
    'Im Stütz hängt die Hüfte nicht durch.',
    'Mach kleine Schritte mit den Händen.',
    'Beug die Knie leicht, wenn du den Boden sonst nicht erreichst.',
  ],
});
