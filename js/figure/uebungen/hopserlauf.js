import { uebung } from '../uebung.js';
import { hopserlauf } from '../sprung.js';

export default uebung(hopserlauf(), {
  haupt: ['quadrizeps', 'gesaess'], neben: ['waden'], geraet: 'Ohne Gerät',
  phasen: {
    hoch: ['Hoch abspringen', 'Ausatmen', 'Spring von einem Bein ab und reiß Knie und Gegenarm hoch.'],
    ab: ['Landen und weiter', 'Einatmen', 'Lande auf demselben Bein und mach einen Schritt auf das andere.'],
  },
  ausfuehrung: [
    'Hüpf locker los wie beim Hopserlauf als Kind.',
    'Drück dich bei jedem Hopser so hoch wie möglich ab.',
    'Zieh ein Knie und den Arm der anderen Seite hoch.',
    'Lande auf dem Sprungbein und wechsle beim nächsten Schritt das Bein.',
  ],
  achten: [
    'Spring vor allem hoch, nicht weit.',
    'Das Sprungbein ist beim Abdrücken ganz gestreckt.',
    'Der Oberkörper bleibt aufrecht.',
    'Lande weich auf dem Vorfuß.',
  ],
});
