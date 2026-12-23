import { uebung } from '../uebung.js';
import { katzeKuh } from '../boden.js';

export default uebung(katzeKuh(), {
  haupt: ['unterer_ruecken'], neben: ['bauch_oben', 'bauch_unten', 'trapez'], geraet: 'Matte',
  phasen: {
    hoch: ['Katze', 'Ausatmen', 'Mach den Rücken rund und zieh das Kinn zur Brust.'],
    ab: ['Kuh', 'Einatmen', 'Lass den Bauch sinken, heb die Brust und schau leicht nach vorn.'],
  },
  ausfuehrung: [
    'Geh in den Vierfüßlerstand, die Hände sind unter den Schultern, die Knie unter der Hüfte.',
    'Atme aus und mach den ganzen Rücken rund.',
    'Atme ein und lass den Bauch langsam sinken.',
    'Wechsel im Rhythmus deines Atems.',
  ],
  achten: [
    'Beweg die Wirbelsäule langsam, Stück für Stück.',
    'Die Arme bleiben gestreckt.',
    'Leg den Kopf nicht weit in den Nacken.',
    'Geh nur so weit, wie es sich gut anfühlt.',
  ],
});
