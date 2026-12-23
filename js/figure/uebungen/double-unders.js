import { uebung } from '../uebung.js';
import { doppelt } from '../seilsprung.js';

export default uebung(doppelt(), {
  haupt: ['waden'], neben: ['quadrizeps', 'unterarme'], geraet: 'Springseil',
  phasen: {
    hoch: ['Hoch springen', 'Ausatmen', 'Spring höher und dreh das Seil zweimal unter den Füßen durch.'],
    ab: ['Landen', 'Einatmen', 'Lande weich auf den Fußballen und spring direkt wieder ab.'],
  },
  ausfuehrung: [
    'Fang mit ein paar einfachen Sprüngen an, bis du im Rhythmus bist.',
    'Spring kräftig aus den Fußgelenken ab und bleib gestreckt.',
    'Dreh das Seil sehr schnell aus den Handgelenken zweimal durch.',
    'Lande auf den Fußballen und spring sofort wieder.',
  ],
  achten: [
    'Zieh die Knie nicht an und kick die Füße nicht nach hinten.',
    'Das Tempo kommt aus den Handgelenken, nicht aus den Armen.',
    'Übe zuerst einen einfachen und einen doppelten Sprung im Wechsel.',
    'Mach Pause, wenn die Waden hart werden.',
  ],
});
