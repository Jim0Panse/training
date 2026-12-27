import { uebung } from '../uebung.js';
import { skater } from '../sprung.js';

export default uebung(skater(), {
  haupt: ['gesaess', 'quadrizeps'], neben: ['adduktoren', 'waden'], geraet: 'Ohne Gerät',
  phasen: {
    ab: ['Abfangen', 'Einatmen', 'Lande auf einem Bein, das andere kreuzt hinten.'],
    hoch: ['Zur Seite springen', 'Ausatmen', 'Drück dich kräftig zur anderen Seite ab.'],
  },
  ausfuehrung: [
    'Stell dich auf ein Bein und beug Hüfte und Knie.',
    'Drück dich explosiv zur Seite ab und spring auf das andere Bein.',
    'Lass das freie Bein hinter dem Standbein vorbeischwingen.',
    'Fang dich weich ab und spring zurück.',
  ],
  achten: [
    'Das Knie bleibt über dem Fuß und fällt nicht nach innen.',
    'Der Rücken bleibt gerade, die Hüfte geht zurück.',
    'Steh erst sicher, dann spring weiter.',
    'Fang mit kurzen Sprüngen an und werde langsam weiter.',
  ],
});
