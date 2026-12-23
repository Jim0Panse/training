import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'schraeg', mit: 'kurzhantel' }), {
  haupt: ['brust', 'schulter_vorne'], neben: ['trizeps'], geraet: 'Schrägbank und zwei Kurzhanteln',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk die Hanteln neben die obere Brust. Die Unterarme bleiben senkrecht.'],
    hoch: ['Drücken', 'Ausatmen', 'Obere Brust und vordere Schulter drücken die Hanteln nach oben und etwas zusammen.'],
  },
  ausfuehrung: [
    'Stell die Lehne auf etwa 30 Grad und setz dich mit den Hanteln auf den Oberschenkeln hin.',
    'Lehn dich zurück und bring die Hanteln mit Schwung aus den Beinen nach oben.',
    'Zieh die Schulterblätter nach hinten unten, die Füße stehen fest.',
    'Atme ein und senk die Hanteln langsam neben die obere Brust ab.',
    'Atme aus und drück sie wieder über die Schultern.',
  ],
  achten: [
    'Der untere Rücken macht kein starkes Hohlkreuz.',
    'Stell die Lehne nicht zu steil, sonst übernimmt die Schulter.',
    'Senk die Hanteln nur so tief, wie es sich in der Schulter gut anfühlt.',
    'Beide Seiten arbeiten gleich schnell.',
  ],
});
