import { uebung } from '../uebung.js';
import { schieben } from '../schlitten.js';

export default uebung(schieben(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Gewichtsschlitten',
  phasen: {
    ab: ['Schritt nach vorn', 'Einatmen', 'Setz den Fuß unter dem Körper auf. Atme über mehrere Schritte ein.'],
    hoch: ['Abdrücken', 'Ausatmen', 'Drück dich über den Fußballen ab und schieb den Schlitten weiter.'],
  },
  ausfuehrung: [
    'Fass die Stangen und lehn dich mit geradem Rücken nach vorn.',
    'Streck die Arme und spann den Bauch an.',
    'Drück dich mit kurzen, kräftigen Schritten ab.',
    'Schieb den Schlitten ohne Stopp bis zum Ende der Bahn.',
  ],
  achten: [
    'Der Rücken bleibt gerade, der Kopf in Verlängerung.',
    'Setz auf dem Fußballen auf.',
    'Halt den Schlitten in Bewegung, das Anfahren kostet am meisten Kraft.',
    'Fang leicht an, der Widerstand hängt stark vom Boden ab.',
  ],
});
