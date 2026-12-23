import { uebung } from '../uebung.js';
import { hampelmann } from '../seilsprung.js';

export default uebung(hampelmann(), {
  haupt: ['waden', 'schulter_seite'], neben: ['quadrizeps', 'gesaess', 'adduktoren'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Auseinander', 'Einatmen', 'Spring in die Grätsche und führ die Arme seitlich über den Kopf.'],
    ab: ['Zusammen', 'Ausatmen', 'Spring wieder zusammen und senk die Arme.'],
  },
  ausfuehrung: [
    'Stell dich aufrecht hin, die Füße sind zusammen, die Arme hängen.',
    'Spring in die Grätsche und heb gleichzeitig die Arme seitlich über den Kopf.',
    'Spring sofort zurück in den Stand und senk die Arme.',
    'Finde einen gleichmäßigen Rhythmus.',
  ],
  achten: [
    'Lande weich auf den Fußballen mit lockeren Knien.',
    'Die Knie zeigen in die Richtung der Füße.',
    'Der Bauch bleibt fest, der Rücken gerade.',
    'Willst du es leiser, geh zur Seite, statt zu springen.',
  ],
});
