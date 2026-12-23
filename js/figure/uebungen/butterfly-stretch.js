import { uebung } from '../uebung.js';
import { schmetterling } from '../boden.js';

export default uebung(schmetterling(), {
  haupt: ['adduktoren'], neben: ['gesaess'], geraet: 'Matte',
  phasen: {
    hoch: ['In die Dehnung', 'Ausatmen', 'Lass die Knie nach außen sinken und neig dich leicht vor.'],
    halten: ['Halten', 'Weiteratmen', 'Atme ruhig weiter. Die Knie sinken durch ihr Gewicht.'],
    ab: ['Lösen', 'Einatmen', 'Richte dich wieder auf und heb die Knie etwas.'],
  },
  ausfuehrung: [
    'Setz dich hin und leg die Fußsohlen aneinander.',
    'Zieh die Füße so weit heran, wie es angenehm ist.',
    'Lass die Knie nach außen sinken.',
    'Neig dich mit geradem Rücken leicht vor und halt die Dehnung 30 Sekunden.',
  ],
  achten: [
    'Drück nicht mit den Händen auf die Knie.',
    'Wipp nicht.',
    'Setz dich auf ein Kissen, wenn der Rücken rund wird.',
    'Weiter entfernte Füße machen die Dehnung leichter.',
  ],
});
