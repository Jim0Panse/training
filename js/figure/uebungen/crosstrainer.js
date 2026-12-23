import { uebung } from '../uebung.js';
import { crosstrainer } from '../treppe.js';

export default uebung(crosstrainer(), {
  haupt: ['quadrizeps'], neben: ['gesaess', 'beinbeuger', 'waden', 'latissimus', 'brust'], geraet: 'Crosstrainer',
  phasen: {
    ab: ['Schieben', 'Einatmen', 'Drück das vordere Bein nach unten und hinten. Atme über mehrere Schritte ein.'],
    hoch: ['Ziehen und weitergehen', 'Ausatmen', 'Zieh den einen Griff zu dir, schieb den anderen weg und geh rund weiter.'],
  },
  ausfuehrung: [
    'Stell dich mittig auf die Trittflächen und nimm die Griffe.',
    'Fang langsam an und finde einen runden Schritt.',
    'Erhöh nach ein paar Minuten den Widerstand.',
    'Geh vorwärts und zwischendurch auch einmal rückwärts.',
  ],
  achten: [
    'Bleib aufrecht und stütz dich nicht auf die Griffe.',
    'Der ganze Fuß bleibt auf der Trittfläche.',
    'Die Knie zeigen nach vorn.',
    'Arme und Beine arbeiten zusammen.',
  ],
});
