import { uebung } from '../uebung.js';
import { boxen } from '../boxen.js';

export default uebung(boxen(true), {
  haupt: ['schulter_vorne', 'seitl_bauch'], neben: ['brust', 'trizeps', 'unterarme', 'waden'], geraet: 'Boxsack, Handschuhe und Bandagen',
  phasen: {
    deckung: ['Deckung', 'Einatmen', 'Die Fäuste sind am Kinn, die Ellbogen nah am Körper.'],
    jab: ['Linke Gerade', 'Kurz ausatmen', 'Schlag die linke Faust gerade an den Sack und hol sie gleich zurück.'],
    cross: ['Rechte Gerade', 'Kurz ausatmen', 'Dreh Hüfte und hinteren Fuß ein und schlag die rechte Faust gerade an den Sack.'],
    haken: ['Linker Haken', 'Kurz ausatmen', 'Dreh dich mit dem ganzen Körper und triff den Sack von der Seite.'],
  },
  ausfuehrung: [
    'Bandagier die Hände und zieh Boxhandschuhe an.',
    'Stell dich so weit weg, dass die gestreckte Faust den Sack gerade trifft.',
    'Schlag kurze Kombinationen und geh danach sofort in die Deckung.',
    'Arbeite in Runden von zwei bis drei Minuten.',
  ],
  achten: [
    'Triff mit den vorderen Knöcheln, das Handgelenk bleibt gerade.',
    'Stoß den Sack nicht weg, sondern schlag schnell und kurz.',
    'Die Kraft kommt aus Beinen, Hüfte und Rumpf.',
    'Schlag am Anfang nur mit halber Kraft.',
  ],
});
