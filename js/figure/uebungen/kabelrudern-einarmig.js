import { uebung } from '../uebung.js';
import { kabelrudern } from '../rudersitz.js';

export default uebung(kabelrudern('einarmig'), {
  haupt: ['latissimus'], neben: ['trapez', 'schulter_hinten', 'bizeps'], geraet: 'Ruderzug am Kabel mit Einhandgriff',
  phasen: {
    hoch: ['Ziehen', 'Ausatmen', 'Zieh den Ellbogen dicht am Körper nach hinten, bis der Griff an den Rippen ist.'],
    ab: ['Zurücklassen', 'Einatmen', 'Lass den Arm langsam nach vorn, bis du die Dehnung im Latissimus spürst.'],
  },
  ausfuehrung: [
    'Häng den Einhandgriff ein und setz dich mit leicht gebeugten Knien hin.',
    'Greif mit einer Hand, die andere liegt auf dem Oberschenkel.',
    'Atme aus und zieh den Ellbogen dicht am Körper nach hinten.',
    'Atme ein und lass den Griff langsam nach vorn.',
    'Mach alle Wiederholungen, dann wechsle die Seite.',
  ],
  achten: [
    'Der Oberkörper dreht sich nicht mit.',
    'Zieh Richtung Hüfte, dann arbeitet der Latissimus am meisten.',
    'Die Schulter bleibt tief.',
    'Mach auf beiden Seiten gleich viele Wiederholungen.',
  ],
});
