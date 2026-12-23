import { uebung } from '../uebung.js';
import { linie } from '../sprung.js';

export default uebung(linie(), {
  haupt: ['waden'], neben: ['quadrizeps', 'adduktoren'], geraet: 'Linie auf dem Boden',
  phasen: {
    hoch: ['Hüpfen', 'Weiteratmen', 'Spring schnell und flach über die Linie.'],
    ab: ['Hüpfen', 'Weiteratmen', 'Bleib auf dem Vorfuß und nur ganz kurz am Boden.'],
  },
  ausfuehrung: [
    'Stell dich mit geschlossenen Füßen neben eine Linie.',
    'Spring mit beiden Füßen seitlich über die Linie und zurück.',
    'Bleib auf dem Vorfuß und halt den Rhythmus gleichmäßig.',
    'Mach kurze, schnelle Sätze.',
  ],
  achten: [
    'Die Sprünge sind niedrig, es zählt das Tempo.',
    'Die Knie sind leicht gebeugt.',
    'Der Oberkörper bleibt ruhig über der Linie.',
    'Hör auf, wenn du langsamer wirst.',
  ],
});
