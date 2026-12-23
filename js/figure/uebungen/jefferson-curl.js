import { uebung } from '../uebung.js';
import { jefferson } from '../beindehnung.js';

export default uebung(jefferson(), {
  haupt: ['beinbeuger', 'unterer_ruecken'], neben: ['trapez'], geraet: 'Kettlebell und Kasten',
  phasen: {
    ab: ['Abrollen', 'Ausatmen', 'Senk erst das Kinn, dann roll Wirbel für Wirbel nach unten.'],
    hoch: ['Aufrollen', 'Einatmen', 'Roll dich vom Becken her auf, der Kopf kommt zuletzt.'],
  },
  ausfuehrung: [
    'Stell dich auf einen festen Kasten und halt eine leichte Kettlebell vor dir.',
    'Nimm das Kinn zur Brust und roll den Rücken langsam ab.',
    'Lass die Arme lang hängen und die Knie fast gestreckt.',
    'Bleib unten kurz und roll dich genauso langsam wieder auf.',
  ],
  achten: [
    'Nimm sehr wenig Gewicht und steigere es nur in kleinen Schritten.',
    'Beweg dich langsam, eine Wiederholung dauert etwa zehn Sekunden.',
    'Die Kettlebell zieht nur, du ziehst nicht mit den Armen.',
    'Lass die Übung bei Rückenbeschwerden aus.',
  ],
});
