import { uebung } from '../uebung.js';
import { treppenlaufen } from '../treppe.js';

export default uebung(treppenlaufen(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Treppe',
  phasen: {
    ab: ['Knie hoch', 'Einatmen', 'Zieh das Knie hoch und setz den Fuß auf die nächste Stufe. Atme über mehrere Stufen ein.'],
    hoch: ['Abdrücken', 'Ausatmen', 'Drück dich kräftig ab und schwing mit den Armen mit.'],
  },
  ausfuehrung: [
    'Such dir eine freie Treppe mit gleichmäßigen Stufen.',
    'Wärm dich auf und geh die Treppe einmal in Ruhe hoch.',
    'Lauf Stufe für Stufe nach oben, die Arme schwingen mit.',
    'Geh zum Erholen langsam wieder hinunter.',
  ],
  achten: [
    'Schau auf die Stufen vor dir.',
    'Setz mindestens den ganzen Vorfuß auf.',
    'Geh hinunter, statt zu laufen, das schont die Knie.',
    'Hör auf, wenn du die Füße nicht mehr sauber hebst.',
  ],
});
