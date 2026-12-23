import { uebung } from '../uebung.js';
import { mitSeil } from '../schlitten.js';

export default uebung(mitSeil(), {
  haupt: ['quadrizeps', 'latissimus'], neben: ['gesaess', 'beinbeuger', 'trapez', 'bizeps', 'unterarme', 'waden'], geraet: 'Gewichtsschlitten mit langem Seil',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh das Seil kräftig zur Hüfte.'],
    ab: ['Nachgreifen', 'Einatmen', 'Greif mit der anderen Hand weit nach vorn und zieh gleich weiter.'],
  },
  ausfuehrung: [
    'Stell dich breit und stabil hin und nimm das gespannte Seil.',
    'Geh leicht in die Knie und lehn dich etwas zurück.',
    'Zieh das Seil mit einer Hand zur Hüfte und greif mit der anderen nach.',
    'Zieh weiter, bis der Schlitten vor dir steht.',
  ],
  achten: [
    'Der Rücken bleibt gerade, zieh nicht nur mit den Armen.',
    'Die Beine drücken bei jedem Zug mit.',
    'Lass das Seil neben dir liegen und tritt nicht darauf.',
    'Halt das Seil immer mit mindestens einer Hand fest.',
  ],
});
