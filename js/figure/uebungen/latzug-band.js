import { uebung } from '../uebung.js';
import { latzugBand } from '../bandkraft.js';

export default uebung(latzugBand(), {
  haupt: ['latissimus'], neben: ['bizeps', 'trapez'], geraet: 'Widerstandsband, hoch oben befestigt',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Ellbogen nach unten zu den Rippen, bis die Hände neben den Schultern sind.'],
    ab: ['Zurück', 'Einatmen', 'Lass die Arme langsam nach oben, bis sie lang sind.'],
  },
  ausfuehrung: [
    'Befestige das Band über Kopfhöhe, zum Beispiel mit einem Türanker oben an einer geschlossenen Tür.',
    'Knie dich davor und nimm in jede Hand ein Ende.',
    'Rück so weit zurück, dass das Band schon mit langen Armen spannt.',
    'Atme aus und zieh die Ellbogen nach unten zu den Rippen.',
    'Atme ein und lass die Arme langsam nach oben.',
  ],
  achten: [
    'Zieh zuerst die Schultern nach unten, dann beug die Arme.',
    'Spann Bauch und Gesäß an, damit der untere Rücken nicht ins Hohlkreuz geht.',
    'Mach das Band so fest, dass es nicht abrutschen kann, und prüf es vorher auf Risse.',
  ],
});
