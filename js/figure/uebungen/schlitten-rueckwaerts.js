import { uebung } from '../uebung.js';
import { rueckwaerts } from '../schlitten.js';

export default uebung(rueckwaerts(), {
  haupt: ['quadrizeps', 'latissimus'], neben: ['gesaess', 'beinbeuger', 'trapez', 'bizeps', 'unterarme', 'waden'], geraet: 'Gewichtsschlitten mit Zugseil',
  phasen: {
    ab: ['Schritt zurück', 'Einatmen', 'Setz den Fußballen hinter dir auf. Atme über mehrere Schritte ein.'],
    hoch: ['Bein strecken', 'Ausatmen', 'Streck das vordere Bein und zieh den Schlitten mit.'],
  },
  ausfuehrung: [
    'Nimm die Enden des Zugseils und geh zurück, bis es gespannt ist.',
    'Lehn dich leicht nach hinten und geh etwas in die Knie.',
    'Geh mit kleinen, kräftigen Schritten rückwärts.',
    'Halt das Seil die ganze Zeit gespannt.',
  ],
  achten: [
    'Prüf vorher, dass die Bahn hinter dir frei ist.',
    'Die Arme bleiben lang, die Schultern sind tief.',
    'Der Rücken bleibt gerade.',
    'Lass das Seil nie ruckartig locker.',
  ],
});
