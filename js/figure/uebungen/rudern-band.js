import { uebung } from '../uebung.js';
import { rudernBand } from '../bandkraft.js';

export default uebung(rudernBand(), {
  haupt: ['latissimus'], neben: ['trapez', 'schulter_hinten', 'bizeps'], geraet: 'Widerstandsband, um beide Füße gelegt',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh die Ellbogen dicht am Körper nach hinten, bis die Hände neben den Rippen sind.'],
    ab: ['Zurück', 'Einatmen', 'Lass die Arme langsam wieder lang werden, das Band bleibt gespannt.'],
  },
  ausfuehrung: [
    'Setz dich mit fast gestreckten Beinen auf eine Matte und leg das Band um beide Fußsohlen.',
    'Nimm in jede Hand ein Ende, so kurz, dass das Band schon vorn spannt.',
    'Atme aus und zieh die Ellbogen dicht am Körper nach hinten.',
    'Zieh am Ende die Schulterblätter zusammen.',
    'Atme ein und lass die Arme langsam nach vorn.',
  ],
  achten: [
    'Bleib mit dem Oberkörper aufrecht, statt mit Schwung nach hinten zu fallen.',
    'Zieh die Zehen an, damit das Band nicht abrutscht.',
    'Zu leicht? Greif kürzer oder leg das Band doppelt.',
    'Prüf das Band vorher auf Risse.',
  ],
});
