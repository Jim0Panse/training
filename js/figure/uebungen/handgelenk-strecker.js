import { uebung } from '../uebung.js';
import { handDehnen } from '../dehnung.js';

export default uebung(handDehnen(true), {
  haupt: ['unterarme'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Zieh den Handrücken nach unten und zu dir.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Du spürst es außen am Unterarm.'],
    ab: ['Lösen', 'Einatmen', 'Lass die Hand langsam wieder los.'],
  },
  ausfuehrung: [
    'Streck einen Arm nach vorn, mach eine Faust und dreh den Handrücken nach oben.',
    'Leg die andere Hand auf den Handrücken.',
    'Zieh die Hand nach unten und zu dir.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann die Hand.',
  ],
  achten: [
    'Der Ellbogen bleibt gestreckt.',
    'Zieh sanft und ohne Ruck.',
    'Die Schulter bleibt unten.',
    'Öffnest du die Faust, wird die Dehnung sanfter.',
  ],
});
