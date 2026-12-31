import { uebung } from '../uebung.js';
import { skaterBand } from '../bandsprung.js';

export default uebung(skaterBand(), {
  haupt: ['gesaess', 'quadrizeps'], neben: ['adduktoren', 'waden'], geraet: 'Schlaufenband um die Taille, seitlich befestigt',
  phasen: {
    ab: ['Abfangen', 'Einatmen', 'Lande weich auf einem Bein und geh in die Hocke.'],
    hoch: ['Abspringen', 'Ausatmen', 'Stoß dich explosiv zur Seite ab.'],
  },
  ausfuehrung: [
    'Befestige das Band seitlich auf Hüfthöhe und leg es dir um die Taille.',
    'Geh zur Seite, bis das Band auch beim Sprung zurück noch spannt.',
    'Stoß dich vom Bein neben dem Band explosiv zur anderen Seite ab.',
    'Lande weich auf einem Bein und spring zurück.',
    'Dreh dich nach dem Satz um und mach gleich viele Sprünge mit der anderen Seite.',
  ],
  achten: [
    'Auf dem Rückweg zieht dich das Band: Brems die Landung mit Bein und Hüfte.',
    'Das Knie zeigt beim Landen in Richtung der Zehen.',
    'Nimm ein leichtes Band, damit die Sprünge schnell bleiben.',
    'Mach das Band so fest, dass es nicht abrutschen kann, und prüf es vorher auf Risse.',
  ],
});
