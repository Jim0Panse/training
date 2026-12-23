import { uebung } from '../uebung.js';
import { trizepsDehnung } from '../dehnung.js';

export default uebung(trizepsDehnung(), {
  haupt: ['trizeps'], neben: ['latissimus'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Zieh den Ellbogen sanft hinter den Kopf.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Die Hand rutscht am Rücken etwas tiefer.'],
    ab: ['Lösen', 'Einatmen', 'Lass den Ellbogen langsam wieder nach vorn.'],
  },
  ausfuehrung: [
    'Heb einen Arm und leg die Hand zwischen die Schulterblätter.',
    'Fass den Ellbogen mit der anderen Hand.',
    'Zieh ihn sanft nach hinten und zur Mitte.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann den Arm.',
  ],
  achten: [
    'Drück den Kopf nicht nach vorn.',
    'Mach kein Hohlkreuz.',
    'Zieh langsam und ohne Ruck.',
    'Kommst du nicht an den Ellbogen, nimm ein Handtuch zu Hilfe.',
  ],
});
