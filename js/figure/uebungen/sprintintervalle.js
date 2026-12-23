import { uebung } from '../uebung.js';
import { sprintintervalle } from '../laufen.js';

export default uebung(sprintintervalle(), {
  haupt: ['beinbeuger', 'gesaess'], neben: ['quadrizeps', 'waden'], geraet: 'Freie, ebene Strecke',
  phasen: {
    schnell: ['Sprinten', 'Kräftig ausatmen', 'Drück dich mit jedem Schritt kraftvoll ab, die Arme schwingen eng am Körper.'],
    locker: ['Locker traben', 'Tief weiteratmen', 'Trab aus und lass Puls und Atem wieder ruhiger werden.'],
  },
  ausfuehrung: [
    'Lauf dich zehn Minuten ein und mach zwei oder drei Steigerungsläufe.',
    'Sprinte 10 bis 30 Sekunden mit hohem Tempo.',
    'Geh oder trab danach, bis du wieder ruhig atmest.',
    'Mach vier bis acht Durchgänge und lauf dich aus.',
  ],
  achten: [
    'Lauf nie kalt los, sonst droht eine Zerrung im Beinbeuger.',
    'Der Fuß setzt unter dem Körper auf, nicht weit davor.',
    'Bleib in Schultern und Gesicht locker.',
    'Hör auf, wenn du deutlich langsamer wirst oder die Technik nachlässt.',
  ],
});
