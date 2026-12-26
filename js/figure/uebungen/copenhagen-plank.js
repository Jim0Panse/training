import { uebung } from '../uebung.js';
import { copenhagen } from '../bauch.js';

export default uebung(copenhagen(), {
  haupt: ['adduktoren'], neben: ['seitl_bauch'], geraet: 'Flachbank, Matte',
  phasen: {
    hoch: ['Halten', 'Ausatmen', 'Atme ruhig aus. Die Innenseite des oberen Beins hält den Körper oben.'],
    ab: ['Halten', 'Einatmen', 'Atme ruhig ein. Der Körper bleibt eine gerade Linie.'],
  },
  ausfuehrung: [
    'Leg dich seitlich vor die Bank und stütz dich auf den Unterarm, der Ellbogen ist unter der Schulter.',
    'Leg den Fuß des oberen Beins auf die Bank.',
    'Heb die Hüfte, bis der Körper gerade ist. Das untere Bein bleibt unter der Bank.',
    'Halt die Position und atme ruhig weiter.',
    'Beginne mit der schwächeren Seite und halt die andere genauso lange.',
  ],
  achten: [
    'Die Hüfte hängt nicht durch.',
    'Leichter wird es, wenn das Knie statt des Fußes auf der Bank liegt.',
    'Hör auf, wenn es in der Leiste zieht.',
    'Fang mit kurzen Zeiten an.',
  ],
});
