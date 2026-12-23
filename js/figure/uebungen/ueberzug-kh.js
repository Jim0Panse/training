import { uebung } from '../uebung.js';
import { ueberzugKH } from '../ruecken.js';

export default uebung(ueberzugKH(), {
  haupt: ['latissimus', 'brust'], neben: ['trizeps'], geraet: 'Flache Bank und eine Kurzhantel',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Führ die Hantel im Bogen hinter den Kopf. Latissimus und Brust werden dabei gedehnt.'],
    hoch: ['Heranziehen', 'Ausatmen', 'Zieh die Hantel im selben Bogen zurück, bis sie über der Brust steht.'],
  },
  ausfuehrung: [
    'Leg dich auf die Bank, die Füße stehen fest am Boden.',
    'Halt eine Kurzhantel mit beiden Handflächen an der oberen Scheibe, der Griff liegt zwischen den Daumen.',
    'Streck die Arme über der Brust, die Ellbogen sind leicht gebeugt.',
    'Atme ein und senk die Hantel langsam hinter den Kopf.',
    'Atme aus und zieh sie im Bogen zurück über die Brust.',
  ],
  achten: [
    'Prüf vor jedem Satz, ob die Scheiben fest sitzen.',
    'Geh nur so tief, wie die Schultern es ohne Ziehen zulassen.',
    'Der untere Rücken bleibt ruhig und hebt nicht weiter ab.',
    'Die Ellbogen bleiben im selben Winkel, sonst wird es eine Trizepsübung.',
  ],
});
