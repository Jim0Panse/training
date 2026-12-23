import { uebung } from '../uebung.js';
import { buch } from '../boden.js';

export default uebung(buch(), {
  haupt: ['brust', 'seitl_bauch'], neben: ['schulter_vorne'], geraet: 'Matte',
  phasen: {
    hoch: ['Öffnen', 'Ausatmen', 'Führ den oberen Arm im Bogen nach hinten, der Blick folgt der Hand.'],
    halten: ['Halten', 'Weiteratmen', 'Atme tief in die Brust. Die Knie bleiben zusammen.'],
    ab: ['Schließen', 'Einatmen', 'Führ den Arm langsam wieder nach vorn.'],
  },
  ausfuehrung: [
    'Leg dich auf die Seite, Hüfte und Knie sind rechtwinklig gebeugt.',
    'Streck beide Arme nach vorn, die Hände liegen aufeinander.',
    'Heb den oberen Arm und dreh die Brust nach hinten auf.',
    'Komm langsam zurück und wechsel nach allen Wiederholungen die Seite.',
  ],
  achten: [
    'Die Knie bleiben aufeinander liegen.',
    'Dreh aus der Brust, nicht nur mit dem Arm.',
    'Die Schulter muss den Boden nicht berühren.',
    'Leg ein Kissen unter den Kopf, wenn der Nacken zieht.',
  ],
});
