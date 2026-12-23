import { uebung } from '../uebung.js';
import { schaukeln } from '../beindehnung.js';

export default uebung(schaukeln(), {
  haupt: ['adduktoren'], neben: ['beinbeuger'], geraet: 'Matte',
  phasen: {
    hoch: ['Zurückschieben', 'Ausatmen', 'Schieb das Gesäß nach hinten, bis es innen am gestreckten Bein zieht.'],
    ab: ['Nach vorn kommen', 'Einatmen', 'Komm langsam zurück, bis die Hüfte über dem Knie steht.'],
  },
  ausfuehrung: [
    'Geh in den Vierfüßlerstand und streck ein Bein gerade zur Seite.',
    'Stell den Fuß dieses Beins flach auf.',
    'Schieb das Gesäß langsam nach hinten.',
    'Komm wieder nach vorn und wechsle nach allen Wiederholungen das Bein.',
  ],
  achten: [
    'Der Rücken bleibt gerade und rundet sich nicht ein.',
    'Die Hände bleiben am Boden.',
    'Das gestreckte Bein bleibt lang, ohne das Knie durchzudrücken.',
    'Geh nur so weit zurück, wie es angenehm zieht.',
  ],
});
