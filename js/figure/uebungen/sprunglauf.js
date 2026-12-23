import { uebung } from '../uebung.js';
import { sprunglauf } from '../sprung.js';

export default uebung(sprunglauf(), {
  haupt: ['gesaess', 'quadrizeps'], neben: ['beinbeuger', 'waden'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Abdrücken', 'Ausatmen', 'Drück dich kräftig ab und zieh das andere Knie nach vorn oben.'],
    ab: ['Fliegen und aufsetzen', 'Einatmen', 'Bleib lange in der Luft und setz den Fuß unter dem Körper auf.'],
  },
  ausfuehrung: [
    'Lauf locker an.',
    'Drück dich bei jedem Schritt so kräftig wie möglich nach vorn oben ab.',
    'Zieh das vordere Knie bis etwa auf Hüfthöhe.',
    'Mach große Schritte über zwanzig bis dreißig Meter.',
  ],
  achten: [
    'Streck das hintere Bein beim Abdrücken ganz.',
    'Der Fuß setzt unter dem Körper auf, nicht weit davor.',
    'Die Arme schwingen gegengleich mit.',
    'Wärm dich gut auf, die Übung ist sehr belastend.',
  ],
});
