import { uebung } from '../uebung.js';
import { streckerEinbeinig } from '../beinmaschine.js';

export default uebung(streckerEinbeinig(), {
  haupt: ['quadrizeps'], geraet: 'Beinstrecker, mit einem Bein',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Der Quadrizeps streckt das Knie und hebt die Rolle. Oben kurz halten.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Rolle langsam herunter, ohne das Gewicht ganz abzusetzen.'],
  },
  ausfuehrung: [
    'Stell die Lehne so ein, dass deine Knie auf Höhe der Drehachse sind.',
    'Leg nur ein Bein hinter die Rolle, das andere hängt locker.',
    'Halte dich an den Griffen fest.',
    'Atme aus und streck das Knie, bis das Bein fast gerade ist.',
    'Atme ein und lass die Rolle langsam wieder herunter.',
  ],
  achten: [
    'Beide Seiten bekommen gleich viele Wiederholungen.',
    'Fang mit der schwächeren Seite an.',
    'Das Becken bleibt gerade auf dem Sitz.',
    'Arbeite ohne Schwung.',
  ],
});
