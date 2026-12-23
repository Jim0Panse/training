import { uebung } from '../uebung.js';
import { kettlebellTragen } from '../tragen.js';

export default uebung(kettlebellTragen(true), {
  haupt: ['schulter_vorne'], neben: ['schulter_seite', 'trapez', 'trizeps', 'seitl_bauch'], geraet: 'Kettlebell',
  phasen: {
    hoch: ['Gehen', 'Weiteratmen', 'Geh langsam. Der Arm bleibt gestreckt über der Schulter.'],
    ab: ['Gehen', 'Weiteratmen', 'Kleine Schritte, die Rippen bleiben unten.'],
  },
  ausfuehrung: [
    'Bring die Kettlebell zur Schulter und drück sie über den Kopf.',
    'Streck den Arm ganz, der Oberarm ist neben dem Ohr.',
    'Spann Bauch und Gesäß an und geh mit kleinen Schritten.',
    'Hol sie am Ende zur Schulter zurück und wechsel den Arm.',
  ],
  achten: [
    'Das Handgelenk bleibt gerade.',
    'Mach kein Hohlkreuz.',
    'Zieh die Schulter nicht zum Ohr hoch.',
    'Kippt der Arm nach vorn, ist das Gewicht zu schwer.',
  ],
});
