import { uebung } from '../uebung.js';
import { boxen } from '../boxen.js';

export default uebung(boxen(), {
  haupt: ['schulter_vorne'], neben: ['seitl_bauch', 'trizeps', 'waden'], geraet: 'Ohne Gerät',
  phasen: {
    deckung: ['Deckung', 'Einatmen', 'Die Fäuste sind am Kinn, die Ellbogen nah am Körper.'],
    jab: ['Linke Gerade', 'Kurz ausatmen', 'Streck die linke Faust gerade nach vorn und dreh sie dabei ein.'],
    cross: ['Rechte Gerade', 'Kurz ausatmen', 'Dreh Hüfte und hinteren Fuß ein und schlag die rechte Faust gerade nach vorn.'],
    haken: ['Linker Haken', 'Kurz ausatmen', 'Dreh dich mit dem ganzen Körper und führ den Ellbogen auf Höhe der Schulter mit.'],
  },
  ausfuehrung: [
    'Stell den linken Fuß nach vorn und den rechten schräg dahinter. Als Linkshänder machst du es umgekehrt.',
    'Heb die Fäuste ans Kinn und zieh die Ellbogen an den Körper.',
    'Schlag einzelne Schläge und kleine Kombinationen in die Luft.',
    'Bleib in Bewegung und arbeite in Runden von zwei bis drei Minuten.',
  ],
  achten: [
    'Die andere Faust bleibt am Kinn.',
    'Streck den Ellbogen nie hart durch, denn hier bremst dich nichts ab.',
    'Die Kraft kommt aus Hüfte und Rumpf.',
    'Hol die Faust so schnell zurück, wie du sie schlägst.',
  ],
});
