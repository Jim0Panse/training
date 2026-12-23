import { uebung } from '../uebung.js';
import { anfersen } from '../laufen.js';

export default uebung(anfersen(), {
  haupt: ['beinbeuger', 'waden'], neben: ['quadrizeps'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Weich aufsetzen', 'Einatmen', 'Setz auf dem Fußballen auf. Atme über mehrere Schritte ein.'],
    hoch: ['Ferse zum Gesäß', 'Ausatmen', 'Zieh die Ferse schnell zum Gesäß, das Knie zeigt nach unten.'],
  },
  ausfuehrung: [
    'Stell dich aufrecht und hüftbreit hin.',
    'Lauf auf der Stelle und zieh die Fersen abwechselnd zum Gesäß.',
    'Setz weich auf dem Fußballen auf.',
    'Schwing die Arme locker mit.',
  ],
  achten: [
    'Die Oberschenkel bleiben fast senkrecht.',
    'Geh nicht ins Hohlkreuz, der Bauch bleibt fest.',
    'Zieh die Ferse aktiv hoch, statt sie nur zu schwingen.',
    'Gut zum Aufwärmen vor dem Laufen.',
  ],
});
