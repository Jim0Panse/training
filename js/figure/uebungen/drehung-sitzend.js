import { uebung } from '../uebung.js';
import { drehSitzend } from '../boden.js';

export default uebung(drehSitzend(), {
  haupt: ['unterer_ruecken', 'seitl_bauch'], neben: ['gesaess', 'trapez'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Dreh den Oberkörper zum aufgestellten Knie.'],
    halten: ['Halten', 'Weiteratmen', 'Werd beim Einatmen lang, dreh beim Ausatmen etwas weiter.'],
    ab: ['Lösen', 'Einatmen', 'Dreh dich langsam wieder nach vorn.'],
  },
  ausfuehrung: [
    'Setz dich hin und streck beide Beine aus.',
    'Stell einen Fuß außen neben das andere Knie.',
    'Leg den Ellbogen der Gegenseite außen an das Knie und dreh dich.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann die Seite.',
  ],
  achten: [
    'Sitz aufrecht, der Rücken bleibt lang.',
    'Beide Sitzknochen bleiben am Boden.',
    'Dreh erst den Bauch, dann die Brust, zuletzt den Kopf.',
    'Drück mit dem Ellbogen nur leicht.',
  ],
});
