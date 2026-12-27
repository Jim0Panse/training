import { uebung } from '../uebung.js';
import { vorbeugeSitz } from '../beindehnung.js';

export default uebung(vorbeugeSitz(), {
  haupt: ['beinbeuger'], neben: ['unterer_ruecken', 'waden'], geraet: 'Matte',
  phasen: {
    hoch: ['Nach vorn beugen', 'Ausatmen', 'Kipp das Becken und wandere mit den Händen Richtung Füße.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Lass den Oberkörper mit jedem Ausatmen etwas tiefer sinken.'],
    ab: ['Aufrichten', 'Einatmen', 'Roll dich langsam wieder auf.'],
  },
  ausfuehrung: [
    'Setz dich mit gestreckten Beinen auf die Matte.',
    'Richte dich auf und kipp das Becken nach vorn.',
    'Wandere mit den Händen an den Beinen entlang nach vorn, am besten bis zu den Zehen.',
    'Halt die Dehnung und atme ruhig weiter.',
  ],
  achten: [
    'Beug erst die Hüfte, dann den Rücken.',
    'Zieh dich nicht mit Kraft nach unten.',
    'Die Knie dürfen leicht gebeugt sein.',
    'Schultern und Nacken bleiben locker.',
  ],
});
