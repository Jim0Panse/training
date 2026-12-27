import { uebung } from '../uebung.js';
import { handDehnen } from '../dehnung.js';

export default uebung(handDehnen(false), {
  haupt: ['unterarme'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Zieh die Finger zu dir, die Handfläche zeigt nach vorn.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Du spürst es innen am Unterarm.'],
    ab: ['Lösen', 'Einatmen', 'Lass die Finger langsam wieder los.'],
  },
  ausfuehrung: [
    'Streck einen Arm nach vorn, die Handfläche zeigt nach oben.',
    'Fass die Finger mit der anderen Hand.',
    'Zieh sie nach unten und zu dir.',
    'Halt die Dehnung 20 bis 30 Sekunden und wechsel dann die Hand.',
  ],
  achten: [
    'Der Ellbogen bleibt gestreckt.',
    'Zieh sanft an den ganzen Fingern, nicht nur an den Spitzen.',
    'Die Schulter bleibt unten.',
    'Hör auf, wenn es kribbelt.',
  ],
});
