import { uebung } from '../uebung.js';
import { treppensteiger } from '../treppe.js';

export default uebung(treppensteiger(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden', 'beinbeuger'], geraet: 'Treppensteiger',
  phasen: {
    ab: ['Fuß auf die Stufe', 'Einatmen', 'Setz den ganzen Fuß auf die nächste Stufe. Atme ruhig ein.'],
    hoch: ['Hochdrücken', 'Ausatmen', 'Drück dich über die ganze Fußsohle hoch und streck die Hüfte.'],
  },
  ausfuehrung: [
    'Stell ein langsames Tempo ein und halt dich beim Aufsteigen fest.',
    'Setz immer den ganzen Fuß auf die Stufe.',
    'Drück dich hoch, bis das Bein fast gestreckt ist.',
    'Lös die Hände, sobald du sicher gehst, oder leg sie nur leicht auf.',
  ],
  achten: [
    'Stütz dich nicht auf die Geländer, sonst arbeiten die Beine weniger.',
    'Bleib aufrecht und schau nach vorn.',
    'Die Knie zeigen in die Richtung der Füße.',
    'Werd zum Schluss langsamer, bevor du absteigst.',
  ],
});
