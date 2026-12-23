import { uebung } from '../uebung.js';
import { plank } from '../bauch.js';

export default uebung(plank(), {
  haupt: ['bauch_oben', 'bauch_unten'], neben: ['seitl_bauch'], geraet: 'Matte',
  phasen: {
    hoch: ['Halten', 'Ausatmen', 'Atme ruhig aus und spann dabei den Bauch fest an.'],
    ab: ['Halten', 'Einatmen', 'Atme ruhig ein. Der Körper bleibt eine gerade Linie.'],
  },
  ausfuehrung: [
    'Stütz dich auf die Unterarme, die Ellbogen sind unter den Schultern.',
    'Streck die Beine nach hinten und stell die Zehen auf.',
    'Heb die Hüfte, bis der Körper gerade ist.',
    'Halt die Position und atme ruhig weiter.',
  ],
  achten: [
    'Die Hüfte hängt nicht durch und steht nicht hoch.',
    'Spann Bauch und Gesäß an.',
    'Der Blick geht zum Boden, der Nacken bleibt lang.',
    'Hör auf, wenn der untere Rücken durchhängt.',
  ],
});
