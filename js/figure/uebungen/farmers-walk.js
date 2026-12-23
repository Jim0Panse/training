import { uebung } from '../uebung.js';
import { farmer } from '../tragen.js';

export default uebung(farmer(), {
  haupt: ['unterarme', 'trapez'], neben: ['seitl_bauch'], geraet: 'Zwei Kurzhanteln',
  phasen: {
    hoch: ['Gehen', 'Weiteratmen', 'Geh aufrecht mit kleinen, ruhigen Schritten.'],
    ab: ['Gehen', 'Weiteratmen', 'Halt die Hanteln fest, die Schultern bleiben hinten.'],
  },
  ausfuehrung: [
    'Stell die Hanteln neben dich und heb sie mit geradem Rücken auf.',
    'Zieh die Schultern leicht nach hinten unten und spann den Bauch an.',
    'Geh mit kleinen, gleichmäßigen Schritten.',
    'Setz die Hanteln am Ende mit geradem Rücken ab.',
  ],
  achten: [
    'Die Hanteln schwingen nicht und stoßen nicht an die Beine.',
    'Der Blick geht nach vorn.',
    'Atme ruhig weiter, statt die Luft anzuhalten.',
    'Hör auf, bevor dir die Hanteln aus der Hand rutschen.',
  ],
});
