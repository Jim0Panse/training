import { uebung } from '../uebung.js';
import { handDehnen } from '../dehnung.js';

export default uebung(handDehnen(false), {
  haupt: ['unterarme'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Zieh die Faust nach unten und zu dir.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Du spürst es innen am Unterarm.'],
    ab: ['Lösen', 'Einatmen', 'Lass die Faust langsam wieder los.'],
  },
  ausfuehrung: [
    'Streck einen Arm nach vorn, mach eine Faust und dreh die Innenseite nach oben.',
    'Leg die andere Hand von oben auf die Faust.',
    'Zieh sie nach unten und zu dir.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann die Hand.',
  ],
  achten: [
    'Der Ellbogen bleibt gestreckt.',
    'Zieh sanft und ohne Ruck.',
    'Die Schulter bleibt unten.',
    'Hör auf, wenn es kribbelt.',
  ],
});
